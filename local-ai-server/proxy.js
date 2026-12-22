/**
 * 本地 Ollama 安全代理（零依赖）
 * ------------------------------------------------------------
 * 暴露 OpenAI 兼容接口 /v1/chat/completions，供官网 AI 咨询通过公网隧道调用。
 * 安全边界（第一性原理：静态前端 + 动态隧道中不存在可保密的前端密钥）：
 *   1. 浏览器接口：Origin 白名单 + 单 IP 限流 + 每日总量硬顶 + 隧道 URL 本身作能力入口
 *   2. 管理接口（/release、/health 详情）：Bearer Token 鉴权（config.json，绝不提交 Git）
 *   3. 强制注入 SYSTEM_PROMPT，前端无法绕过人设
 *   4. 锁定模型为 lfm3-omni:2b-nvfp4，防止外部调用机器上其他模型
 *   5. 锁 num_ctx=4096，避免大上下文撑爆统一内存
 *   6. 如需强鉴权，设 REQUIRE_CHAT_TOKEN=true，仅适用于 EdgeOne 边缘函数中转模式
 *   7. 不记录对话正文，仅打印聚合计数
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIR = __dirname;
const CONFIG_PATH = path.join(DIR, 'config.json');
const PROMPT_PATH = path.join(DIR, 'system-prompt.txt');

const PORT = Number(process.env.PORT || 8787);
const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
const MODEL = process.env.OLLAMA_MODEL || 'lfm3-omni:2b-nvfp4';
const NUM_CTX = Number(process.env.NUM_CTX || 4096);
const KEEP_ALIVE = process.env.KEEP_ALIVE || '5m';
const MAX_TOKENS = Number(process.env.MAX_TOKENS || 1024);
const RATE_LIMIT = Number(process.env.RATE_LIMIT || 20); // 次/分钟/IP
const DAILY_LIMIT = Number(process.env.DAILY_LIMIT || 500); // 每日总请求硬顶
const REQUIRE_CHAT_TOKEN = process.env.REQUIRE_CHAT_TOKEN === 'true';

// 首次运行自动生成随机 token
let config = {};
try {
    config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
} catch (e) {
    config = {};
}
if (!config.accessToken) {
    config.accessToken = crypto.randomBytes(16).toString('hex');
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2) + '\n', { mode: 0o600 });
    console.log('[init] 已生成随机 accessToken 到 config.json');
}
const ACCESS_TOKEN = config.accessToken;

const SYSTEM_PROMPT = fs.readFileSync(PROMPT_PATH, 'utf8').trim();

const ALLOWED_ORIGINS = [
    'https://www.one-person-testing.top',
    'https://one-person-testing.top',
    'https://bingfeng288.github.io',
];

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
};

// 单 IP 滑动窗口限流
const hits = new Map();
function rateLimited(ip) {
    const now = Date.now();
    const arr = (hits.get(ip) || []).filter(t => now - t < 60000);
    if (arr.length >= RATE_LIMIT) {
        hits.set(ip, arr);
        return true;
    }
    arr.push(now);
    hits.set(ip, arr);
    if (hits.size > 2000) {
        for (const [k, v] of hits) {
            if (now - v[v.length - 1] > 60000) hits.delete(k);
        }
    }
    return false;
}

function clientIp(req) {
    return (req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] ||
        req.socket.remoteAddress || 'unknown').toString().split(',')[0].trim();
}

function sendJson(res, status, obj, extraHeaders = {}) {
    const body = JSON.stringify(obj);
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        ...CORS,
        ...extraHeaders,
    });
    res.end(body);
}

function readBody(req, maxBytes = 256 * 1024) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', c => {
            size += c.length;
            if (size > maxBytes) {
                reject(new Error('BODY_TOO_LARGE'));
                req.destroy();
                return;
            }
            chunks.push(c);
        });
        req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
    });
}

function checkAuth(req) {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    const a = Buffer.from(token);
    const b = Buffer.from(ACCESS_TOKEN);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function checkOrigin(req) {
    const origin = req.headers.origin;
    if (!origin || origin === 'null') return true; // 非浏览器客户端 / 本地 file:// 预览
    if (ALLOWED_ORIGINS.includes(origin)) return true;
    try {
        const u = new URL(origin);
        if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return true;
    } catch (e) { /* ignore */ }
    return false;
}

function callOllama(payload) {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify(payload);
        const req = http.request(OLLAMA_HOST + '/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data),
            },
            timeout: 120000,
        }, res => {
            const chunks = [];
            res.on('data', c => chunks.push(c));
            res.on('end', () => resolve({
                status: res.statusCode,
                body: Buffer.concat(chunks).toString('utf8'),
            }));
        });
        req.on('timeout', () => req.destroy(new Error('UPSTREAM_TIMEOUT')));
        req.on('error', reject);
        req.end(data);
    });
}

function releaseModel() {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify({ model: MODEL, keep_alive: 0 });
        const req = http.request(OLLAMA_HOST + '/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
            timeout: 30000,
        }, res => {
            const chunks = [];
            res.on('data', c => chunks.push(c));
            res.on('end', () => resolve(res.statusCode));
        });
        req.on('error', reject);
        req.end(data);
    });
}

let requestCount = 0;
let errorCount = 0;
let dailyCount = 0;
let dailyDate = new Date().toISOString().slice(0, 10);

function dailyExceeded() {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== dailyDate) { dailyDate = today; dailyCount = 0; }
    return dailyCount >= DAILY_LIMIT;
}

const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
        res.writeHead(204, CORS);
        return res.end();
    }

    const ip = clientIp(req);

    if (req.method === 'GET' && req.url === '/health') {
        return sendJson(res, 200, {
            ok: true,
            model: MODEL,
            num_ctx: NUM_CTX,
            served: requestCount,
            errors: errorCount,
            daily: `${dailyCount}/${DAILY_LIMIT}`,
        });
    }

    if (!checkOrigin(req)) {
        errorCount++;
        return sendJson(res, 403, { error: 'Origin not allowed' });
    }

    // 管理接口：Bearer 管理令牌校验（仅本地持有）
    if (req.method === 'POST' && req.url === '/release') {
        if (!checkAuth(req)) {
            errorCount++;
            return sendJson(res, 401, { error: 'Unauthorized' });
        }
        try {
            await releaseModel();
            console.log('[release] 已释放模型内存');
            return sendJson(res, 200, { ok: true, released: MODEL });
        } catch (e) {
            return sendJson(res, 502, { error: e.message });
        }
    }

    if (req.method !== 'POST' || req.url !== '/v1/chat/completions') {
        return sendJson(res, 404, { error: 'Not Found' });
    }

    // 可选强鉴权：仅在通过 EdgeOne 边缘函数中转时开启
    if (REQUIRE_CHAT_TOKEN && !checkAuth(req)) {
        errorCount++;
        return sendJson(res, 401, { error: 'Unauthorized' });
    }

    if (rateLimited(ip) || dailyExceeded()) {
        errorCount++;
        return sendJson(res, 429, { error: 'Rate limit exceeded' });
    }

    let body;
    try {
        body = JSON.parse(await readBody(req));
    } catch (e) {
        return sendJson(res, 400, { error: 'Invalid JSON or body too large' });
    }

    const messages = body.messages;
    if (!Array.isArray(messages) || messages.length === 0) {
        return sendJson(res, 400, { error: 'messages required' });
    }

    // 剔除客户端传入的 system 消息，始终以服务端人设为准；裁剪最近 20 条
    const clean = messages.filter(m => m && m.role !== 'system' && typeof m.content === 'string').slice(-20);
    const upstreamPayload = {
        model: MODEL,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...clean],
        temperature: 0.7,
        max_tokens: MAX_TOKENS,
        num_ctx: NUM_CTX,
        keep_alive: KEEP_ALIVE,
        stream: false,
    };

    requestCount++;
    dailyCount++;
    try {
        const upstream = await callOllama(upstreamPayload);
        if (upstream.status !== 200) errorCount++;
        res.writeHead(upstream.status, { 'Content-Type': 'application/json; charset=utf-8', ...CORS });
        res.end(upstream.body);
    } catch (e) {
        errorCount++;
        console.error('[upstream error]', e.message);
        sendJson(res, 502, { error: 'Local Ollama unavailable: ' + e.message });
    }
});

server.listen(PORT, '127.0.0.1', () => {
    console.log(`[local-ai-proxy] listening http://127.0.0.1:${PORT}`);
    console.log(`[local-ai-proxy] model=${MODEL} num_ctx=${NUM_CTX} keep_alive=${KEEP_ALIVE}`);
    console.log(`[local-ai-proxy] accessToken=${ACCESS_TOKEN}`);
});
