const axios = require('axios');
const WebSocket = require('ws');
const fs = require('fs');
const { HttpsProxyAgent } = require('https-proxy-agent');
require('dotenv').config();

const colors = {
  reset: "\x1b[0m", cyan: "\x1b[36m", green: "\x1b[32m",
  yellow: "\x1b[33m", red: "\x1b[31m", white: "\x1b[37m",
  bold: "\x1b[1m", magenta: "\x1b[35m", blue: "\x1b[94m",
  gray: "\x1b[90m",
};

const logger = {
  info: (msg) => console.log(`${colors.white}[ℹ] ${msg}${colors.reset}`),
  warn: (msg) => console.log(`${colors.yellow}[⚠] ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}[✗] ${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}[✓] ${msg}${colors.reset}`),
  loading: (msg) => console.log(`${colors.cyan}[↻] ${msg}${colors.reset}`),
  mining: (msg) => console.log(`${colors.magenta}[⛏] ${msg}${colors.reset}`),
  banner: () => {
    console.log(`${colors.cyan}${colors.bold}`);
    console.log(`╔══════════════════════════════════════╗`);
    console.log(`║   DeltaHash Auto Bot                 ║`);
    console.log(`║   Enhanced Edition v3.0              ║`);
    console.log(`║                                      ║`);
    console.log(`║   by Tamadung                        ║`);
    console.log(`╚══════════════════════════════════════╝${colors.reset}`);
  },
  separator: () => console.log(`${colors.gray}${'━'.repeat(65)}${colors.reset}`),
  box: (title, content) => {
    const width = 63;
    console.log(`\n${colors.cyan}╭${'─'.repeat(width)}╮${colors.reset}`);
    console.log(`${colors.cyan}│${colors.reset} ${colors.bold}${title}${colors.reset}${' '.repeat(width - title.length - 1)}${colors.cyan}│${colors.reset}`);
    console.log(`${colors.cyan}├${'─'.repeat(width)}┤${colors.reset}`);
    content.forEach(line => {
      const cleanLine = line.replace(/\x1b\[[0-9;]*m/g, '');
      const padding = width - cleanLine.length - 1;
      console.log(`${colors.cyan}│${colors.reset} ${line}${' '.repeat(padding)}${colors.cyan}│${colors.reset}`);
    });
    console.log(`${colors.cyan}╰${'─'.repeat(width)}╯${colors.reset}\n`);
  }
};

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
];

const getRandomUserAgent = () => USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// ── DEVICE PROFILES ──────────────────────────────────────────
const DEVICE_PROFILES = [
  { // Win Desktop — Intel Iris Xe, i7-1165G7
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="144", "Google Chrome";v="144"',
    platform: 'Windows', os: 'Win32', engine: 'V8 14.4.83',
    gpu: 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)',
    screens: ['1920x1080', '2560x1440'], viewports: ['1920x937', '1903x937', '2560x1317'],
    cores: 8, memory: '8GB', pixelRatio: 1, colorDepth: '24-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, Segoe UI, Tahoma, Verdana, Calibri',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context',
  },
  { // Win Desktop — NVIDIA GTX 1650, Ryzen 5
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="143", "Google Chrome";v="143"',
    platform: 'Windows', os: 'Win32', engine: 'V8 14.3.56',
    gpu: 'ANGLE (NVIDIA, NVIDIA GeForce GTX 1650 Direct3D11 vs_5_0 ps_5_0, D3D11)',
    screens: ['1920x1080', '1366x768'], viewports: ['1920x937', '1903x969', '1366x625'],
    cores: 6, memory: '16GB', pixelRatio: 1, colorDepth: '24-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, Segoe UI, Tahoma, Georgia, Impact',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax',
  },
  { // Win Desktop — NVIDIA RTX 3060, i7-12700K
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="144", "Google Chrome";v="144"',
    platform: 'Windows', os: 'Win32', engine: 'V8 14.4.83',
    gpu: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)',
    screens: ['2560x1440', '1920x1080', '3840x2160'], viewports: ['2560x1317', '1920x969', '3840x2057'],
    cores: 12, memory: '32GB', pixelRatio: 1, colorDepth: '24-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, Segoe UI, Tahoma, Verdana, Calibri, Consolas',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax, OES_element_index_uint',
  },
  { // Win Desktop — Intel UHD 630, i5-9600K
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="142", "Google Chrome";v="142"',
    platform: 'Windows', os: 'Win32', engine: 'V8 14.2.120',
    gpu: 'ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E92) Direct3D11 vs_5_0 ps_5_0, D3D11)',
    screens: ['1920x1080', '1680x1050'], viewports: ['1920x937', '1680x917'],
    cores: 6, memory: '16GB', pixelRatio: 1, colorDepth: '24-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, Segoe UI, Tahoma, Verdana, Trebuchet MS',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context',
  },
  { // Win Laptop — Intel HD 620, i5-7200U
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="143", "Google Chrome";v="143"',
    platform: 'Windows', os: 'Win32', engine: 'V8 14.3.56',
    gpu: 'ANGLE (Intel, Intel(R) HD Graphics 620 (0x00005916) Direct3D11 vs_5_0 ps_5_0, D3D11)',
    screens: ['1366x768', '1536x864'], viewports: ['1366x625', '1536x722'],
    cores: 4, memory: '8GB', pixelRatio: 1, colorDepth: '24-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, Segoe UI, Tahoma, Verdana',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context',
  },
  { // Win Desktop — AMD Radeon RX 580, Ryzen 7
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="144", "Google Chrome";v="144"',
    platform: 'Windows', os: 'Win32', engine: 'V8 14.4.83',
    gpu: 'ANGLE (AMD, AMD Radeon RX 580 (0x000067DF) Direct3D11 vs_5_0 ps_5_0, D3D11)',
    screens: ['1920x1080', '2560x1080'], viewports: ['1920x937', '2560x937'],
    cores: 8, memory: '16GB', pixelRatio: 1, colorDepth: '24-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, Segoe UI, Tahoma, Verdana, Calibri',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax',
  },
  { // Win Desktop — NVIDIA RTX 4070, i9-13900K
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="144", "Google Chrome";v="144"',
    platform: 'Windows', os: 'Win32', engine: 'V8 14.4.83',
    gpu: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11 vs_5_0 ps_5_0, D3D11)',
    screens: ['2560x1440', '3840x2160'], viewports: ['2560x1317', '3840x2057'],
    cores: 16, memory: '32GB', pixelRatio: 1, colorDepth: '24-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, Segoe UI, Tahoma, Verdana, Calibri, Consolas, Cascadia Code',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax, OES_element_index_uint, WEBGL_compressed_texture_s3tc',
  },
  { // Win Laptop — NVIDIA GTX 1050 Ti, i7-7700HQ
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="142", "Google Chrome";v="142"',
    platform: 'Windows', os: 'Win32', engine: 'V8 14.2.120',
    gpu: 'ANGLE (NVIDIA, NVIDIA GeForce GTX 1050 Ti Direct3D11 vs_5_0 ps_5_0, D3D11)',
    screens: ['1920x1080', '1536x864'], viewports: ['1920x937', '1536x722'],
    cores: 4, memory: '8GB', pixelRatio: 1, colorDepth: '24-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, Segoe UI, Tahoma, Verdana',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax',
  },
  { // Win Desktop — AMD RX 6600 XT, Ryzen 5 5600X
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="143", "Google Chrome";v="143"',
    platform: 'Windows', os: 'Win32', engine: 'V8 14.3.56',
    gpu: 'ANGLE (AMD, AMD Radeon RX 6600 XT (0x000073FF) Direct3D11 vs_5_0 ps_5_0, D3D11)',
    screens: ['1920x1080', '2560x1440'], viewports: ['1920x937', '2560x1317'],
    cores: 6, memory: '16GB', pixelRatio: 1, colorDepth: '24-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, Segoe UI, Tahoma, Verdana, Calibri',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax, OES_element_index_uint',
  },
  { // Win Desktop — NVIDIA RTX 2060, i5-10400F
    ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="144", "Google Chrome";v="144"',
    platform: 'Windows', os: 'Win32', engine: 'V8 14.4.83',
    gpu: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 2060 Direct3D11 vs_5_0 ps_5_0, D3D11)',
    screens: ['1920x1080'], viewports: ['1920x937', '1903x969'],
    cores: 6, memory: '16GB', pixelRatio: 1, colorDepth: '24-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, Segoe UI, Tahoma, Verdana, Georgia',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax',
  },
  { // MacBook Pro — Apple M1
    ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="144", "Google Chrome";v="144"',
    platform: 'macOS', os: 'MacIntel', engine: 'V8 14.4.83',
    gpu: 'ANGLE (Apple, Apple M1, OpenGL 4.1)',
    screens: ['2560x1600', '1440x900'], viewports: ['1440x789', '2560x1419'],
    cores: 8, memory: '8GB', pixelRatio: 2, colorDepth: '30-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, San Francisco, Helvetica Neue, Menlo, Monaco',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax',
  },
  { // MacBook Air — Apple M2
    ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="143", "Google Chrome";v="143"',
    platform: 'macOS', os: 'MacIntel', engine: 'V8 14.3.56',
    gpu: 'ANGLE (Apple, Apple M2, OpenGL 4.1)',
    screens: ['2560x1664', '1470x956'], viewports: ['1470x823', '2560x1500'],
    cores: 8, memory: '16GB', pixelRatio: 2, colorDepth: '30-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, San Francisco, Helvetica Neue, Menlo, Monaco, Avenir',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax, OES_element_index_uint',
  },
  { // Ubuntu — NVIDIA GTX 1660 (Mesa)
    ua: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="144", "Google Chrome";v="144"',
    platform: 'Linux', os: 'Linux x86_64', engine: 'V8 14.4.83',
    gpu: 'ANGLE (NVIDIA Corporation, NVIDIA GeForce GTX 1660/PCIe/SSE2, OpenGL 4.6.0)',
    screens: ['1920x1080', '2560x1440'], viewports: ['1920x955', '2560x1335'],
    cores: 8, memory: '16GB', pixelRatio: 1, colorDepth: '24-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, DejaVu Sans, Liberation Sans, Noto Sans, Ubuntu',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax',
  },
  { // Pop!_OS — NVIDIA RTX 3070 (proprietary)
    ua: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="144", "Google Chrome";v="144"',
    platform: 'Linux', os: 'Linux x86_64', engine: 'V8 14.4.83',
    gpu: 'ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 3070/PCIe/SSE2, OpenGL 4.6.0)',
    screens: ['2560x1440', '3440x1440'], viewports: ['2560x1335', '3440x1335'],
    cores: 12, memory: '32GB', pixelRatio: 1, colorDepth: '24-bit',
    fonts: 'Inter, Arial, Helvetica, Times New Roman, Courier New, DejaVu Sans, Liberation Sans, Noto Sans, Fira Sans',
    webglExt: 'ANGLE, EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax, OES_element_index_uint, WEBGL_compressed_texture_s3tc',
  },
];

// ── ANDROID DEVICE PROFILES ──────────────────────────────────
const ANDROID_DEVICE_PROFILES = [
  { // Samsung Galaxy S23 Ultra — Snapdragon 8 Gen 2
    ua: 'Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Mobile Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="144", "Google Chrome";v="144"',
    platform: 'Android', os: 'Linux armv8l', engine: 'V8 14.4.83',
    gpu: 'Adreno (TM) 740',
    screens: ['1080x2340', '360x780'], viewports: ['360x693', '412x869'],
    cores: 8, memory: '12GB', pixelRatio: 3, colorDepth: '24-bit',
    fonts: 'Roboto, Arial, Helvetica, Times New Roman, Courier New, Noto Sans',
    webglExt: 'EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax, OES_element_index_uint',
  },
  { // Samsung Galaxy A54 — Exynos 1380
    ua: 'Mozilla/5.0 (Linux; Android 13; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="143", "Google Chrome";v="143"',
    platform: 'Android', os: 'Linux armv8l', engine: 'V8 14.3.56',
    gpu: 'Mali-G68 MC4',
    screens: ['1080x2340', '360x780'], viewports: ['360x693'],
    cores: 8, memory: '8GB', pixelRatio: 3, colorDepth: '24-bit',
    fonts: 'Roboto, Arial, Helvetica, Times New Roman, Courier New, Noto Sans',
    webglExt: 'EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context',
  },
  { // Xiaomi Redmi Note 12 — Snapdragon 685
    ua: 'Mozilla/5.0 (Linux; Android 13; 23028RA60L) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Mobile Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="144", "Google Chrome";v="144"',
    platform: 'Android', os: 'Linux armv8l', engine: 'V8 14.4.83',
    gpu: 'Adreno (TM) 610',
    screens: ['1080x2400', '393x851'], viewports: ['393x786'],
    cores: 8, memory: '4GB', pixelRatio: 2.75, colorDepth: '24-bit',
    fonts: 'Roboto, Arial, Helvetica, Times New Roman, Noto Sans, Noto Serif',
    webglExt: 'EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax',
  },
  { // Realme C55 — Helio G88
    ua: 'Mozilla/5.0 (Linux; Android 13; RMX3710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="142", "Google Chrome";v="142"',
    platform: 'Android', os: 'Linux armv8l', engine: 'V8 14.2.120',
    gpu: 'Mali-G52 MC2',
    screens: ['1080x2400', '393x851'], viewports: ['393x786'],
    cores: 8, memory: '8GB', pixelRatio: 2.75, colorDepth: '24-bit',
    fonts: 'Roboto, Arial, Helvetica, Times New Roman, Noto Sans',
    webglExt: 'EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context',
  },
  { // OPPO A78 — Snapdragon 680
    ua: 'Mozilla/5.0 (Linux; Android 13; CPH2565) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="143", "Google Chrome";v="143"',
    platform: 'Android', os: 'Linux armv8l', engine: 'V8 14.3.56',
    gpu: 'Adreno (TM) 610',
    screens: ['1080x2400', '412x869'], viewports: ['412x805'],
    cores: 8, memory: '8GB', pixelRatio: 2.625, colorDepth: '24-bit',
    fonts: 'Roboto, Arial, Helvetica, Times New Roman, Noto Sans',
    webglExt: 'EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax',
  },
  { // Vivo Y36 — Snapdragon 680
    ua: 'Mozilla/5.0 (Linux; Android 13; V2248) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Mobile Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="144", "Google Chrome";v="144"',
    platform: 'Android', os: 'Linux armv8l', engine: 'V8 14.4.83',
    gpu: 'Adreno (TM) 610',
    screens: ['1080x2408', '412x869'], viewports: ['412x805'],
    cores: 8, memory: '8GB', pixelRatio: 2.625, colorDepth: '24-bit',
    fonts: 'Roboto, Arial, Helvetica, Times New Roman, Noto Sans',
    webglExt: 'EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context',
  },
  { // Google Pixel 7 — Google Tensor G2
    ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Mobile Safari/537.36',
    secChUa: '"Not(A:Brand";v="8", "Chromium";v="144", "Google Chrome";v="144"',
    platform: 'Android', os: 'Linux armv8l', engine: 'V8 14.4.83',
    gpu: 'Mali-G710 MC10',
    screens: ['1080x2400', '412x869'], viewports: ['412x815'],
    cores: 8, memory: '8GB', pixelRatio: 2.625, colorDepth: '24-bit',
    fonts: 'Roboto, Arial, Helvetica, Google Sans, Noto Sans, Noto Serif',
    webglExt: 'EXT_texture_filter_anisotropic, OES_standard_derivatives, WEBGL_lose_context, EXT_blend_minmax, OES_element_index_uint',
  },
];
const TIMEZONE_POOL = ['Asia/Jakarta', 'Asia/Jakarta', 'Asia/Jakarta', 'Asia/Makassar', 'Asia/Singapore', 'America/New_York', 'Europe/London', 'Asia/Tokyo', 'Asia/Seoul', 'Australia/Sydney'];
const LOCALE_POOL = [
  { locale: 'en-US', prefLangs: 'en-US, en, id', acceptLang: 'en-US,en;q=0.9,id;q=0.8' },
  { locale: 'en-US', prefLangs: 'en-US, en',     acceptLang: 'en-US,en;q=0.9' },
  { locale: 'en-GB', prefLangs: 'en-GB, en',     acceptLang: 'en-GB,en;q=0.9,en-US;q=0.8' },
  { locale: 'id-ID', prefLangs: 'id-ID, id, en', acceptLang: 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7' },
  { locale: 'en-US', prefLangs: 'en-US, en, id', acceptLang: 'en-US,en;q=0.9,id;q=0.8' },
];

// Generate a stable per-account fingerprint: v_ + 16 hex chars seeded by index
function generateFingerprint(seed) {
  const chars = '0123456789abcdef';
  let result = 'v_';
  // Simple deterministic hash from seed
  let n = (seed * 2654435761) >>> 0;
  for (let i = 0; i < 16; i++) {
    n = (n * 1664525 + 1013904223) >>> 0;
    result += chars[n % 16];
  }
  return result;
}

function pseudoHash(seed, len = 32) {
  const chars = '0123456789abcdef';
  let result = '';
  let n = (seed * 1664525 + 1013904223) >>> 0;
  for (let i = 0; i < len; i++) {
    n = (n * 22695477 + 1) >>> 0;
    result += chars[n % 16];
  }
  return result;
}

// Function to load proxies from proxy.txt
function loadProxies() {
  try {
    if (!fs.existsSync('proxy.txt')) {
      logger.info('proxy.txt not found, running without proxy');
      return [];
    }

    const proxyData = fs.readFileSync('proxy.txt', 'utf8');
    const proxies = proxyData
      .split('\n')
      .map(line => line.trim())
      .filter(line => line && !line.startsWith('#'));

    if (proxies.length > 0) {
      logger.success(`Loaded ${proxies.length} proxy/proxies from proxy.txt`);
    }
    
    return proxies;
  } catch (error) {
    logger.warn(`Failed to load proxy.txt: ${error.message}`);
    return [];
  }
}

// Function to parse proxy string - supports multiple formats
function parseProxy(proxyString) {
  if (!proxyString) return null;

  try {
    // Remove any protocol prefix (http://, https://, socks5://)
    let cleanProxy = proxyString.replace(/^(https?:\/\/|socks5:\/\/)/i, '');

    // Format 1: username:password@host:port (Standard URL format)
    // Example: user:pass@proxy.com:8080
    if (cleanProxy.includes('@')) {
      const [auth, hostPort] = cleanProxy.split('@');
      const [username, password] = auth.split(':');
      const [host, port] = hostPort.split(':');
      
      return {
        host: host.trim(),
        port: parseInt(port),
        username: username.trim(),
        password: password.trim()
      };
    }

    // Format 2 & 3: host:port or host:port:username:password
    const parts = cleanProxy.split(':');
    
    if (parts.length === 2) {
      // Format 2: host:port (No authentication)
      return {
        host: parts[0].trim(),
        port: parseInt(parts[1]),
        username: '',
        password: ''
      };
    } else if (parts.length === 4) {
      // Format 3: host:port:username:password
      return {
        host: parts[0].trim(),
        port: parseInt(parts[1]),
        username: parts[2].trim(),
        password: parts[3].trim()
      };
    }
    
    logger.warn(`Invalid proxy format: ${proxyString}`);
    return null;
  } catch (error) {
    logger.error(`Failed to parse proxy: ${proxyString} - ${error.message}`);
    return null;
  }
}

class DeltaHashMiner {
  constructor(token, accountIndex, proxyConfig) {
    this.token = token;
    this.accountIndex = accountIndex;
    this.accountName = `Account ${accountIndex}`;
    this.baseURL = 'https://portal.deltahash.ai/api';
    this.wsURL = 'wss://portal.deltahash.ai/ws';
    this.ws = null;
    this.isConnected = false;
    this.isMining = false;
    this.heartbeatInterval = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.userData = null;
    this.miningStatus = null;
    this.proxyAgent = null;
    
    // Assign stable device profile & fingerprint per account
    // Start with Computer profile — will switch to Android if server detects mismatch
    this.isAndroidMode = false;
    this.desktopProfile = DEVICE_PROFILES[accountIndex % DEVICE_PROFILES.length];
    this.androidProfile = ANDROID_DEVICE_PROFILES[accountIndex % ANDROID_DEVICE_PROFILES.length];
    this.deviceProfile  = this.desktopProfile; // active profile
    this.fingerprint = generateFingerprint(accountIndex * 31337);
    this.timezone = TIMEZONE_POOL[accountIndex % TIMEZONE_POOL.length];
    this.localeInfo = LOCALE_POOL[accountIndex % LOCALE_POOL.length];
    this.userAgent = this.deviceProfile.ua;
    this.registeredDeviceInfo = null;
    this.registeredDeviceId   = null;
    
    // Statistics tracking
    this.stats = {
      totalHeartbeats: 0,
      totalEarned: 0,
      sessionStartTime: Date.now(),
      lastHeartbeat: null,
      errors: 0,
      reconnects: 0
    };
    
    // NEW: Mining update counter untuk deteksi masalah heartbeat
    this.miningUpdateCounter = 0;
    this.maxMiningUpdatesWithoutHeartbeat = 10;
    this.isRestarting = false;
    
    this.setupProxy(proxyConfig);
  }

  setupProxy(proxyConfig) {
    if (proxyConfig) {
      let proxyUrl;
      
      if (proxyConfig.username && proxyConfig.password) {
        proxyUrl = `http://${proxyConfig.username}:${proxyConfig.password}@${proxyConfig.host}:${proxyConfig.port}`;
      } else {
        proxyUrl = `http://${proxyConfig.host}:${proxyConfig.port}`;
      }
      
      this.proxyAgent = new HttpsProxyAgent(proxyUrl);
      this.log('info', `Proxy: ${colors.cyan}${proxyConfig.host}:${proxyConfig.port}${colors.reset}`);
    } else {
      this.log('info', `Proxy: ${colors.gray}disabled${colors.reset}`);
    }
  }

  switchToAndroidMode() {
    if (!this.isAndroidMode) {
      this.isAndroidMode = true;
      this.deviceProfile = this.androidProfile;
      this.userAgent = this.androidProfile.ua;
      this.log('warn', `🤖 Switched to Android mode: ${colors.cyan}${this.androidProfile.ua.substring(0, 60)}...${colors.reset}`);
    }
  }

  switchToDesktopMode() {
    if (this.isAndroidMode) {
      this.isAndroidMode = false;
      this.deviceProfile = this.desktopProfile;
      this.userAgent = this.desktopProfile.ua;
      this.log('info', `💻 Switched to Desktop mode`);
    }
  }

  getHeaders() {
    const isMobile = this.isAndroidMode;
    return {
      'accept': '*/*',
      'accept-language': this.localeInfo.acceptLang,
      'content-type': 'application/json',
      'sec-ch-ua': this.deviceProfile.secChUa,
      'sec-ch-ua-mobile': isMobile ? '?1' : '?0',
      'sec-ch-ua-platform': `"${this.deviceProfile.platform}"`,
      'sec-fetch-dest': 'empty',
      'sec-fetch-mode': 'cors',
      'sec-fetch-site': 'same-origin',
      'cookie': `connect.sid=${this.token}; dth_fp=${this.fingerprint}`,
      'referer': 'https://portal.deltahash.ai/mining',
      'user-agent': this.userAgent
    };
  }

  getAxiosConfig() {
    const config = {
      headers: this.getHeaders(),
      timeout: 30000
    };
    
    if (this.proxyAgent) {
      config.httpsAgent = this.proxyAgent;
      config.proxy = false;
    }
    
    return config;
  }

  log(type, message) {
    const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false });
    const prefix = `${colors.gray}[${timestamp}]${colors.reset} ${colors.blue}${this.accountName}${colors.reset}`;
    
    switch(type) {
      case 'success': 
        console.log(`${prefix} ${colors.green}✓${colors.reset} ${message}`); 
        break;
      case 'error': 
        console.log(`${prefix} ${colors.red}✗${colors.reset} ${message}`); 
        break;
      case 'warn': 
        console.log(`${prefix} ${colors.yellow}⚠${colors.reset} ${message}`); 
        break;
      case 'mining': 
        console.log(`${prefix} ${colors.magenta}⛏${colors.reset} ${message}`); 
        break;
      default: 
        console.log(`${prefix} ${colors.cyan}ℹ${colors.reset} ${message}`);
    }
  }

  async getUserInfo() {
    try {
      const response = await axios.get(`${this.baseURL}/auth/me`, this.getAxiosConfig());

      if (response.data && response.data.user) {
        this.userData = response.data.user;
        // Update accountName to include actual username
        this.accountName = `Acc#${this.accountIndex}(${this.userData.username})`;
        
        logger.box(`📊 ${this.accountName} - Account Information`, [
          `${colors.white}Username       ${colors.gray}:${colors.reset} ${colors.cyan}${this.userData.username}${colors.reset}`,
          `${colors.white}Balance        ${colors.gray}:${colors.reset} ${colors.green}${this.userData.balance.toFixed(6)}${colors.reset} ${colors.yellow}SETH${colors.reset}`,
          `${colors.white}Referral Code  ${colors.gray}:${colors.reset} ${colors.magenta}${this.userData.referralCode}${colors.reset}`,
          `${colors.white}Referrals      ${colors.gray}:${colors.reset} ${colors.cyan}${this.userData.referralCount}${colors.reset} users`,
          `${colors.white}Referral Earned${colors.gray}:${colors.reset} ${colors.yellow}${this.userData.totalReferralEarned.toFixed(6)}${colors.reset} SETH`,
          `${colors.white}Mining Streak  ${colors.gray}:${colors.reset} ${colors.green}${this.userData.miningStreakDays}${colors.reset} days`,
          `${colors.white}Epochs Joined  ${colors.gray}:${colors.reset} ${colors.blue}${this.userData.totalEpochsParticipated}${colors.reset}`,
        ]);
        
        return true;
      }
      return false;
    } catch (error) {
      this.stats.errors++;
      this.log('error', `Failed to get user info: ${error.message}`);
      return false;
    }
  }

  async getMiningStatus() {
    try {
      const response = await axios.get(`${this.baseURL}/mining/status`, this.getAxiosConfig());

      if (response.data) {
        this.miningStatus = response.data;
        return response.data;
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  async getBoostersInfo() {
    try {
      const response = await axios.get(`${this.baseURL}/boosters`, this.getAxiosConfig());
      if (response.data) {
        return response.data;
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  async activateBooster(boosterId) {
    try {
      const response = await axios.post(
        `${this.baseURL}/boosters/activate`,
        { boosterId },
        this.getAxiosConfig()
      );

      if (response.data && response.data.success) {
        this.log('success', `Booster activated! Multiplier: ${colors.green}${response.data.multiplier}x${colors.reset}`);
        return true;
      }
      return false;
    } catch (error) {
      this.log('error', `Failed to activate booster: ${error.message}`);
      return false;
    }
  }

  async claimDailyBonus() {
    try {
      const response = await axios.post(
        `${this.baseURL}/mining/claim-daily`,
        {},
        this.getAxiosConfig()
      );

      if (response.data && response.data.success) {
        this.log('success', `Daily bonus claimed! +${colors.yellow}${response.data.amount}${colors.reset} SETH`);
        return true;
      }
      return false;
    } catch (error) {
      // Silent fail - daily bonus might not be available
      return false;
    }
  }

  async checkDeviceConnected() {
    try {
      const response = await axios.get(`${this.baseURL}/profile`, this.getAxiosConfig());
      if (response.data) {
        const { deviceConnected, deviceInfo, deviceId } = response.data;
        this.registeredDeviceInfo = deviceInfo || null;
        this.registeredDeviceId   = deviceId   || null;
        return deviceConnected === true;
      }
      return false;
    } catch (error) {
      return false;
    }
  }

  async linkUserFingerprint() {
    try {
      const response = await axios.post(
        `${this.baseURL}/track/link-user`,
        { fingerprint: this.fingerprint },
        {
          ...this.getAxiosConfig(),
          headers: {
            ...this.getHeaders(),
            'origin': 'https://portal.deltahash.ai',
            'referer': 'https://portal.deltahash.ai/'
          }
        }
      );
      if (response.data && response.data.ok) {
        this.log('success', `Fingerprint linked: ${colors.cyan}${this.fingerprint}${colors.reset}`);
        return true;
      }
      return false;
    } catch (error) {
      this.log('warn', `Fingerprint link failed: ${error.message}`);
      return false;
    }
  }

  buildDeviceData() {
    const dp = this.deviceProfile;
    const screen = dp.screens[0];
    const viewport = dp.viewports[0];
    const seed = this.accountIndex;
    const today = new Date();
    const dateFormat = `${today.getMonth()+1}/${today.getDate()}/${today.getFullYear()}`;
    const domComplete = 80 + (seed % 200);

    let browser, deviceType, platform, quirks, touch, pointer;

    if (this.isAndroidMode) {
      browser    = 'Chrome Mobile / Blink';
      deviceType = 'Android Smartphone';
      platform   = 'Mobile';
      quirks     = 'WebKit-prefixed, Mobile';
      touch      = 'Multi-touch';
      pointer    = 'Touch';
    } else {
      browser  = 'Chrome / Blink';
      platform = 'Desktop';
      quirks   = 'WebKit-prefixed';
      touch    = 'None';
      pointer  = 'Mouse/Trackpad';
      if (dp.platform === 'macOS') {
        deviceType = dp.gpu.includes('M1') || dp.gpu.includes('M2') ? 'MacBook Pro' : 'iMac';
      } else if (dp.platform === 'Linux') {
        deviceType = 'Linux Desktop';
      } else {
        deviceType = 'Desktop Workstation';
      }
    }

    return {
      browser,
      os: dp.os,
      userAgent: dp.ua,
      platform,
      engine: dp.engine,
      deviceType,
      screenRes: screen,
      viewport,
      pixelRatio: dp.pixelRatio,
      colorDepth: dp.colorDepth,
      locale: this.localeInfo.locale,
      timezone: this.timezone,
      canvasHash: pseudoHash(seed * 7 + 1),
      webglHash: pseudoHash(seed * 13 + 2),
      gpu: dp.gpu,
      audioHash: pseudoHash(seed * 17 + 3),
      cores: dp.cores,
      memory: dp.memory,
      fonts: dp.fonts,
      codecs: 'H.264, VP9, AV1, AAC, MP3, Opus',
      quirks,
      extensions: dp.webglExt,
      perfTiming: `Navigation Start: 0ms, DOM Complete: ${domComplete}ms`,
      language: this.localeInfo.locale,
      prefLangs: this.localeInfo.prefLangs,
      dateFormat,
      cookies: 'Enabled',
      localStorage: 'Available',
      sessionStorage: 'Available',
      indexedDb: 'Available',
      doNotTrack: 'Unspecified',
      touch,
      pointer,
      webgl: 'WebGL 2.0 Supported'
    };
  }

  async connectDevice() {
    try {
      const deviceData = this.buildDeviceData();
      const response = await axios.post(
        `${this.baseURL}/devices/connect`,
        { deviceData },
        {
          ...this.getAxiosConfig(),
          headers: {
            ...this.getHeaders(),
            'origin': 'https://portal.deltahash.ai',
            'referer': 'https://portal.deltahash.ai/mining'
          }
        }
      );

      if (response.status === 200 || (response.data && !response.data.error)) {
        this.log('success', `Device connected! GPU: ${colors.cyan}${deviceData.gpu.substring(0, 50)}...${colors.reset}`);
        return true;
      }
      this.log('warn', `Device connect response: ${JSON.stringify(response.data)}`);
      return false;
    } catch (error) {
      const msg = error.response?.data?.message || error.message;
      this.log('warn', `Device connect failed: ${msg}`);
      return false;
    }
  }

  isJsonResponse(data) {
    // HTML fallback pages are returned for unknown routes - skip them
    return typeof data === 'object' && data !== null;
  }

  async disconnectDevice() {
    const headers = { ...this.getHeaders(), 'origin': 'https://portal.deltahash.ai' };
    const cfg = { ...this.getAxiosConfig(), headers };

    // Step 1: disconnect mining session first
    try {
      const r = await axios.post(`${this.baseURL}/mining/disconnect`, null, cfg);
      if (this.isJsonResponse(r.data)) {
        this.log('info', `mining/disconnect → ${r.status} ${JSON.stringify(r.data)}`);
      }
    } catch (e) { /* silent */ }
    await delay(1500);

    // Step 2: disconnect device session
    try {
      const r = await axios.post(`${this.baseURL}/devices/disconnect`, {}, cfg);
      if (this.isJsonResponse(r.data)) {
        this.log('info', `devices/disconnect → ${r.status} ${JSON.stringify(r.data)}`);
      }
    } catch (e) { /* silent */ }
    await delay(1500);

    this.log('success', `Device sessions cleared — ready to re-register`);
    return true;
  }

  async connectDeviceForce() {
    const headers = { ...this.getHeaders(), 'origin': 'https://portal.deltahash.ai' };
    const cfg = { ...this.getAxiosConfig(), headers };
    const deviceData = this.buildDeviceData();

    // Try standard connect
    try {
      const r = await axios.post(`${this.baseURL}/devices/connect`, { deviceData }, cfg);
      if (this.isJsonResponse(r.data)) {
        this.log('info', `[DEVICE] connect → ${r.status} ${JSON.stringify(r.data)}`);
        if (r.status === 200) return true;
      }
    } catch (e) {
      const msg = e.response?.data?.message || e.message;
      const isJson = this.isJsonResponse(e.response?.data);
      if (isJson) this.log('info', `[DEVICE] connect → ${e.response?.status} ${msg}`);

      // "Device already connected" but deviceInfo=null means session stuck
      // Try disconnect mining again then retry
      if (msg && msg.includes('already connected')) {
        this.log('warn', `Session stuck — forcing mining disconnect and retrying...`);
        try {
          await axios.post(`${this.baseURL}/mining/disconnect`, null, cfg);
        } catch (_) { /* silent */ }
        await delay(2000);

        try {
          const r2 = await axios.post(`${this.baseURL}/devices/connect`, { deviceData }, cfg);
          if (this.isJsonResponse(r2.data)) {
            this.log('info', `[DEVICE] retry connect → ${r2.status} ${JSON.stringify(r2.data)}`);
            if (r2.status === 200) return true;
          }
        } catch (e2) {
          const msg2 = e2.response?.data?.message || e2.message;
          if (this.isJsonResponse(e2.response?.data)) {
            this.log('error', `[DEVICE] retry connect → ${e2.response?.status} ${msg2}`);
          }
        }
      }
    }
    return false;
  }

  isDeviceMismatch(errorMsg) {
    return errorMsg && (
      errorMsg.toLowerCase().includes('device mismatch') ||
      errorMsg.toLowerCase().includes('registered with') ||
      errorMsg.toLowerCase().includes('different device')
    );
  }

  async ensureDeviceConnected() {
    this.log('info', `Checking device connection status...`);
    const isConnected = await this.checkDeviceConnected();

    if (isConnected) {
      // Device already connected — detect if Android or Desktop
      const info = this.registeredDeviceInfo;
      const infoStr = JSON.stringify(info || '').toLowerCase();
      const isAndroid = infoStr.includes('android') || infoStr.includes('mobile') ||
                        (this.registeredDeviceId && String(this.registeredDeviceId).toLowerCase().includes('android'));

      if (isAndroid) {
        this.switchToAndroidMode();
        this.log('success', `Device connected as Android — using Android profile ✓`);
      } else {
        this.switchToDesktopMode();
        this.log('success', `Device already connected as Computer ✓`);
      }
      return true;
    }

    // No device connected yet — register fresh as Computer
    this.log('warn', `No device connected — registering as Computer...`);
    this.switchToDesktopMode();

    await this.linkUserFingerprint();
    await delay(1000);
    const connected = await this.connectDeviceForce();
    await delay(1000);

    if (connected) {
      this.log('success', `Device registered as Computer ✓`);
    } else {
      this.log('warn', `Device registration pending — will auto-detect on mining connect`);
    }
    return connected;
  }

  async connectMining() {
    try {
      const response = await axios.post(
        `${this.baseURL}/mining/connect`,
        {},
        this.getAxiosConfig()
      );

      if (response.data && response.data.success) {
        this.isConnected = true;
        this.isMining = true;
        this.log('success', `Mining connected! Epoch: ${colors.yellow}${response.data.epochNumber}${colors.reset}`);
        return true;
      }
      this.log('warn', `Mining connect response: ${JSON.stringify(response.data)}`);
      return false;
    } catch (error) {
      this.stats.errors++;
      const errMsg = error.response?.data?.message || error.message;
      this.log('error', `Failed to connect mining: ${errMsg}`);

      // Auto-fix device mismatch by switching to the correct device profile
      if (this.isDeviceMismatch(errMsg)) {
        if (errMsg.includes('Android') && !this.isAndroidMode) {
          // Server says we registered with Android — switch to Android mode
          this.switchToAndroidMode();
          this.log('warn', `⚡ Switching to Android mode and retrying...`);
        } else if (!errMsg.includes('Android') && this.isAndroidMode) {
          // Server says we registered with Computer — switch to Desktop mode
          this.switchToDesktopMode();
          this.log('warn', `⚡ Switching to Desktop mode and retrying...`);
        } else {
          this.log('error', `⚠️  Device mismatch cannot be resolved automatically.`);
          this.log('error', `⚠️  Please login to portal.deltahash.ai and reset your device.`);
          return false;
        }

        // Retry mining connect with new profile (no disconnect needed)
        await delay(2000);
        try {
          const retry = await axios.post(`${this.baseURL}/mining/connect`, {}, this.getAxiosConfig());
          if (retry.data && retry.data.success) {
            this.isConnected = true;
            this.isMining = true;
            this.log('success', `Mining connected after profile switch! Epoch: ${colors.yellow}${retry.data.epochNumber}${colors.reset}`);
            return true;
          }
          this.log('error', `Retry after switch failed: ${JSON.stringify(retry.data)}`);
        } catch (retryErr) {
          this.log('error', `Retry failed: ${retryErr.response?.data?.message || retryErr.message}`);
        }
      }

      return false;
    }
  }

  async disconnectMining() {
    try {
      const response = await axios.post(
        `${this.baseURL}/mining/disconnect`,
        null,
        this.getAxiosConfig()
      );

      if (response.data && response.data.success) {
        this.isConnected = false;
        this.isMining = false;
        this.log('info', 'Mining disconnected');
        return true;
      }
      return false;
    } catch (error) {
      this.log('error', `Failed to disconnect mining: ${error.message}`);
      return false;
    }
  }

  async sendHeartbeat() {
    try {
      const response = await axios.post(
        `${this.baseURL}/mining/heartbeat`,
        {},
        this.getAxiosConfig()
      );

      if (response.data && response.data.success) {
        this.stats.totalHeartbeats++;
        this.stats.lastHeartbeat = new Date();
        this.stats.totalEarned += response.data.tokensEarned || 0;
        
        // NEW: Reset counter ketika heartbeat berhasil
        this.miningUpdateCounter = 0;
        
        const earned = response.data.tokensEarned.toFixed(6);
        const balance = response.data.newBalance.toFixed(6);
        
        console.log(
          `${colors.gray}[${new Date().toLocaleTimeString('en-US', { hour12: false })}]${colors.reset} ` +
          `${colors.blue}${this.accountName}${colors.reset} ` +
          `${colors.green}♥${colors.reset} ` +
          `Heartbeat ${colors.cyan}#${this.stats.totalHeartbeats}${colors.reset} ` +
          `${colors.gray}|${colors.reset} ` +
          `Earned: ${colors.yellow}${earned}${colors.reset} ` +
          `${colors.gray}|${colors.reset} ` +
          `Balance: ${colors.green}${balance}${colors.reset} ` +
          `${colors.gray}| Epoch ${response.data.epochNumber}${colors.reset}`
        );
        return true;
      }
      return false;
    } catch (error) {
      this.stats.errors++;
      this.log('error', `Heartbeat failed: ${error.message}`);
      return false;
    }
  }

  startHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(async () => {
      if (this.isMining) {
        await this.sendHeartbeat();
      }
    }, 30000);

    this.log('info', `Heartbeat monitor started (30s interval)`);
  }

  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
      this.log('info', 'Heartbeat monitor stopped');
    }
  }

  // Auto-recovery: disconnect mining via API then reconnect when heartbeat stalls
  async checkAndRestartIfNeeded() {
    if (this.isRestarting) return;

    if (this.miningUpdateCounter >= this.maxMiningUpdatesWithoutHeartbeat) {
      this.isRestarting = true;
      this.log('warn', `${colors.red}No heartbeat for ${this.miningUpdateCounter} epochs — reconnecting mining...${colors.reset}`);

      // Step 1: Call /api/mining/disconnect
      try {
        const res = await axios.post(
          `${this.baseURL}/mining/disconnect`,
          null,
          this.getAxiosConfig()
        );
        if (res.data && res.data.success) {
          this.log('success', `Mining disconnected (API) ✓`);
        }
      } catch (e) {
        this.log('warn', `Disconnect error: ${e.message}`);
      }

      this.isMining    = false;
      this.isConnected = false;
      this.stopHeartbeat();

      // Step 2: Wait briefly then reconnect
      await delay(5000);
      this.miningUpdateCounter = 0;

      // Step 3: Reconnect
      const ok = await this.connectMining();
      if (ok) {
        this.startHeartbeat();
        this.log('success', `${colors.green}Mining reconnected after stall recovery!${colors.reset}`);
      } else {
        this.log('error', `Reconnect failed — will retry full startMining in 10s`);
        await delay(10000);
        await this.startMining();
      }

      this.isRestarting = false;
    }
  }

  connectWebSocket() {
    try {
      const wsOptions = {
        headers: {
          'cookie': `connect.sid=${this.token}`,
          'user-agent': this.userAgent
        }
      };
      
      if (this.proxyAgent) {
        wsOptions.agent = this.proxyAgent;
      }
      
      this.ws = new WebSocket(this.wsURL, wsOptions);

      this.ws.on('open', () => {
        this.log('success', 'WebSocket connected');
        this.reconnectAttempts = 0;
      });

      this.ws.on('message', (data) => {
        try {
          const message = JSON.parse(data);
          
          if (message.type === 'mining_update') {
            this.miningUpdateCounter++;
            const dthAmount = (message.data.activeMiners * 0.32 * 1.6).toFixed(2);
            const counterColor = this.miningUpdateCounter >= 7 ? colors.red : colors.gray;
            this.log('info',
              `Epoch: ${colors.yellow}${message.data.epochNumber}${colors.reset} | ` +
              `Miners: ${colors.cyan}${message.data.activeMiners}${colors.reset} | ` +
              `Est: ${colors.green}${dthAmount} DTH${colors.reset} ` +
              `${counterColor}[⏱ ${this.miningUpdateCounter}/${this.maxMiningUpdatesWithoutHeartbeat}]${colors.reset}`
            );
            this.checkAndRestartIfNeeded();
            
          } else if (message.type === 'wave_update') {
            // Silent
          }
        } catch (e) {
          // Silent catch
        }
      });

      this.ws.on('error', (error) => {
        this.stats.errors++;
        this.log('error', `WebSocket error: ${error.message}`);
      });

      this.ws.on('close', () => {
        this.log('warn', 'WebSocket disconnected');
        this.handleReconnect();
      });

    } catch (error) {
      this.stats.errors++;
      this.log('error', `Failed to connect WebSocket: ${error.message}`);
      this.handleReconnect();
    }
  }

  async handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.log('error', `Max reconnect attempts reached. Restarting mining...`);
      this.stats.reconnects++;
      this.reconnectAttempts = 0;
      await this.stopMining();
      await delay(5000);
      await this.startMining();
      return;
    }

    this.reconnectAttempts++;
    const waitTime = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
    this.log('warn', `Reconnecting in ${waitTime/1000}s (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
    
    await delay(waitTime);
    this.connectWebSocket();
  }

  async startMining() {
    this.log('loading', `${colors.cyan}Starting mining process...${colors.reset}`);

    const userInfoSuccess = await this.getUserInfo();
    if (!userInfoSuccess) {
      this.log('error', 'Failed to retrieve user info. Retrying in 10s...');
      await delay(10000);
      return this.startMining();
    }

    await delay(1000);

    // Try to claim daily bonus
    await this.claimDailyBonus();
    await delay(1000);

    // Ensure device is connected before mining
    await this.ensureDeviceConnected();
    await delay(1000);

    const status = await this.getMiningStatus();
    if (status) {
      this.log('info', `Current mining speed: ${status.miningSpeed} | Multiplier: ${status.multiplier}x`);
    }

    await delay(1000);

    const connectSuccess = await this.connectMining();
    if (!connectSuccess) {
      this.log('error', 'Failed to connect mining. Retrying in 10s...');
      await delay(10000);
      return this.startMining();
    }

    await delay(1000);

    this.startHeartbeat();
    this.connectWebSocket();

    this.log('success', `${colors.green}Mining started successfully!${colors.reset}`);
  }

  async stopMining() {
    this.log('loading', 'Stopping mining...');
    
    this.stopHeartbeat();
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    await this.disconnectMining();
    
    this.log('info', 'Mining stopped');
  }
}

async function main() {
  logger.banner();

  // Load tokens from .env
  const tokens = [];
  let tokenIndex = 1;
  
  while (process.env[`TOKEN_${tokenIndex}`]) {
    let token = process.env[`TOKEN_${tokenIndex}`].trim();
    if (token && !token.startsWith('#')) {
      if (token.startsWith('connect.sid=')) {
        token = token.replace('connect.sid=', '');
      }
      tokens.push(token);
    }
    tokenIndex++;
  }

  if (tokens.length === 0) {
    logger.error('No tokens found in .env file!');
    logger.info('Please add tokens in format: TOKEN_1=connect.sid=s%3A...');
    logger.info('Example .env:');
    logger.info('TOKEN_1=s%3AyourToken1');
    logger.info('TOKEN_2=s%3AyourToken2');
    logger.info('TOKEN_3=s%3AyourToken3');
    process.exit(1);
  }

  // Load proxies from proxy.txt
  const proxyStrings = loadProxies();
  const proxies = proxyStrings.map(parseProxy).filter(p => p !== null);

  logger.success(`Found ${tokens.length} account(s) to mine`);
  if (proxies.length > 0) {
    logger.success(`Loaded ${proxies.length} proxy/proxies`);
  }
  logger.separator();

  // Show account list before starting
  tokens.forEach((_, i) => {
    const proxy = proxies[i] ? `${proxies[i].host}:${proxies[i].port}` : 'no proxy';
    logger.info(`  ${colors.cyan}[Acc #${i+1}]${colors.reset} Token: ${colors.gray}...${tokens[i].slice(-12)}${colors.reset} | Proxy: ${colors.yellow}${proxy}${colors.reset}`);
  });
  logger.separator();

  // Create miners with proxy assignment
  const miners = tokens.map((token, index) => {
    const proxyConfig = proxies[index] || null;
    return new DeltaHashMiner(token, index + 1, proxyConfig);
  });

  // Start all miners
  for (const miner of miners) {
    await miner.startMining();
    await delay(2000);
  }

  logger.separator();
  logger.success(`All ${miners.length} account(s) are now mining! Press Ctrl+C to stop.`);
  // Print active account summary
  miners.forEach(m => {
    const mode = m.isAndroidMode ? `${colors.green}Android${colors.reset}` : `${colors.cyan}Desktop${colors.reset}`;
    logger.info(`  ${colors.blue}${m.accountName}${colors.reset} | Mode: ${mode}`);
  });

  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\n');
    logger.separator();
    logger.warn('Shutting down...');
    
    for (const miner of miners) {
      await miner.stopMining();
    }
    
    logger.separator();
    logger.success('All miners stopped. Goodbye! 👋');
    process.exit(0);
  });
}

main().catch((error) => {
  logger.error(`Fatal error: ${error.message}`);
  process.exit(1);
});