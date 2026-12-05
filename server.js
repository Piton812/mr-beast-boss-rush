/* ============================================================
   MR BEAST: БОСС-РАШ — локальный статический сервер.
   Нужен для стабильного pointer lock и загрузки Babylon.js
   при открытии через http:// (можно и просто открыть index.html).
   Запуск: node server.js   (или двойной клик по start_game.bat)
   ============================================================ */
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { exec } = require('child_process');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8091;
let activePort = PORT;
let portTries = 0;
const MAX_PORT_TRIES = 10;

// Все IPv4-адреса компьютера в локальной сети (для телефона по Wi-Fi).
function lanAddresses() {
  const out = [];
  const nets = os.networkInterfaces();
  Object.keys(nets).forEach(function (name) {
    (nets[name] || []).forEach(function (net) {
      if (!net || net.family !== 'IPv4' || net.internal) return;
      out.push({ name: name, address: net.address });
    });
  });
  return out;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.map': 'application/json; charset=utf-8'
};

const server = http.createServer(function (req, res) {
  let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/' || urlPath === '') urlPath = '/index.html';

  // Проверка живости сервера (для лаунчера и диагностики).
  if (urlPath === '/health') {
    const body = JSON.stringify({ ok: true, mp: true, port: activePort });
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*'
    });
    return res.end(body);
  }

  // Служебный адрес: список ссылок для телефона.
  if (urlPath === '/info') {
    const lan = lanAddresses();
    const body = JSON.stringify({
      port: activePort,
      ips: lan,
      urls: lan.map(function (item) {
        return 'http://' + item.address + ':' + activePort + '/';
      })
    }, null, 2);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*'
    });
    return res.end(body);
  }

  // Ссылки-приглашения для друзей (LAN + localhost).
  if (urlPath === '/invite') {
    const lan = lanAddresses();
    const urls = lan.map(function (item) {
      const ws = 'ws://' + item.address + ':' + activePort;
      return 'http://' + item.address + ':' + activePort + '/?mp=1&server=' + encodeURIComponent(ws);
    });
    const localWs = 'ws://127.0.0.1:' + activePort;
    urls.push('http://127.0.0.1:' + activePort + '/?mp=1&server=' + encodeURIComponent(localWs));
    const body = JSON.stringify({ port: activePort, urls: urls }, null, 2);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*'
    });
    return res.end(body);
  }

  // Открыть экран мультиплеера по короткому адресу.
  if (urlPath === '/multiplayer' || urlPath === '/mp') {
    res.writeHead(302, { Location: '/?mp=1', 'Cache-Control': 'no-store' });
    return res.end('Переход: /?mp=1');
  }

  const rel = path.normalize(urlPath).replace(/^([/\\])+/, '');
  const file = path.join(ROOT, rel);

  if (!file.startsWith(ROOT)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('403 Forbidden');
  }

  fs.stat(file, function (err, stat) {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found: ' + urlPath);
    }
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': stat.size,
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*'
    });
    fs.createReadStream(file).pipe(res);
  });
});

/* ============================================================
   МУЛЬТИПЛЕЕР: WebSocket и лобби (без внешних зависимостей).
   ============================================================ */
const clients = new Map();
const lobbies = new Map();
let lobbySeq = 0;

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_MESSAGE = 16384;
const MAX_PLAYERS = 8;
const STATE_HZ = 15;

function shortId() {
  return crypto.randomBytes(4).toString('hex');
}

function sanitizeText(value, max) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .trim()
    .slice(0, max);
}

function wsFrame(opcode, payload) {
  const data = Buffer.isBuffer(payload) ? payload : Buffer.from(String(payload || ''), 'utf8');
  const len = data.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x80 | opcode, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, data]);
}

function wsSend(client, message) {
  if (!client || !client.socket || client.socket.destroyed) return;
  try {
    client.socket.write(wsFrame(0x1, JSON.stringify(message)));
  } catch (error) { /* сокет уже закрыт */ }
}

function wsClose(client, code) {
  if (!client || !client.socket || client.socket.destroyed) return;
  try {
    const payload = Buffer.alloc(2);
    payload.writeUInt16BE(code || 1000, 0);
    client.socket.write(wsFrame(0x8, payload));
  } catch (error) { /* пусто */ }
  try { client.socket.end(); } catch (error) { /* пусто */ }
}

server.on('upgrade', function (req, socket) {
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }
  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    'Sec-WebSocket-Accept: ' + accept + '\r\n\r\n'
  );
  socket.setNoDelay(true);

  const client = {
    id: shortId(),
    socket: socket,
    buffer: Buffer.alloc(0),
    name: 'Игрок',
    lobbyId: null,
    lastChat: 0,
    state: null
  };
  clients.set(client.id, client);
  socket.on('data', function (chunk) {
    client.buffer = Buffer.concat([client.buffer, chunk]);
    readFrames(client);
  });
  socket.on('close', function () { dropClient(client); });
  socket.on('error', function () { dropClient(client); });
  wsSend(client, { t: 'hello', id: client.id });
});

function readFrames(client) {
  let buf = client.buffer;
  for (;;) {
    if (buf.length < 2) break;
    const b0 = buf[0];
    const b1 = buf[1];
    const opcode = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
    let len = b1 & 0x7f;
    let offset = 2;
    if (len === 126) {
      if (buf.length < 4) break;
      len = buf.readUInt16BE(2);
      offset = 4;
    } else if (len === 127) {
      if (buf.length < 10) break;
      len = Number(buf.readBigUInt64BE(2));
      offset = 10;
    }
    if (len > MAX_MESSAGE) {
      wsClose(client, 1009);
      return;
    }
    const need = offset + (masked ? 4 : 0) + len;
    if (buf.length < need) break;
    let mask = null;
    if (masked) {
      mask = buf.slice(offset, offset + 4);
      offset += 4;
    }
    let payload = buf.slice(offset, offset + len);
    if (masked) {
      payload = Buffer.from(payload);
      for (let i = 0; i < payload.length; i += 1) payload[i] ^= mask[i & 3];
    }
    buf = buf.slice(need);
    if (opcode === 0x8) {
      wsClose(client);
      return;
    }
    if (opcode === 0x9) {
      try { client.socket.write(wsFrame(0xA, payload)); } catch (error) { /* пусто */ }
      continue;
    }
    if (opcode === 0xA) continue;
    if (opcode === 0x1) {
      handleMessage(client, payload.toString('utf8'));
    }
  }
  client.buffer = buf;
}

function passwordHash(value) {
  const text = String(value || '');
  if (!text) return '';
  return crypto.createHash('sha256').update(text).digest('hex');
}

function publicLobby(lobby) {
  return {
    id: lobby.id,
    name: lobby.name,
    players: lobby.players.size,
    max: lobby.maxPlayers,
    locked: !!lobby.passwordHash,
    state: lobby.state
  };
}

function lobbyPayload(lobby, client) {
  const players = [];
  lobby.players.forEach(function (member) {
    players.push({ id: member.id, name: member.name, ready: !!member.ready });
  });
  return {
    t: 'joined',
    lobby: {
      id: lobby.id,
      name: lobby.name,
      max: lobby.maxPlayers,
      locked: !!lobby.passwordHash,
      hostId: lobby.hostId,
      state: lobby.state,
      bossId: lobby.bossId || null,
      bossHp: lobby.bossHp || 0,
      bossMaxHp: lobby.bossMaxHp || 0,
      players: players
    },
    you: { id: client.id, host: lobby.hostId === client.id }
  };
}

function sendLobbies(client) {
  const list = [];
  lobbies.forEach(function (lobby) { list.push(publicLobby(lobby)); });
  wsSend(client, { t: 'lobbies', list: list });
}

function broadcastLobby(lobby, message, exceptId) {
  lobby.players.forEach(function (member) {
    if (exceptId && member.id === exceptId) return;
    wsSend(member, message);
  });
}

function refreshPlayers(lobby) {
  const players = [];
  lobby.players.forEach(function (member) {
    players.push({ id: member.id, name: member.name, ready: !!member.ready });
  });
  broadcastLobby(lobby, {
    t: 'players',
    players: players,
    hostId: lobby.hostId,
    state: lobby.state
  });
}

function leaveLobby(client) {
  if (!client.lobbyId) return;
  const lobby = lobbies.get(client.lobbyId);
  client.lobbyId = null;
  client.state = null;
  client.ready = false;
  if (!lobby) return;
  lobby.players.delete(client.id);
  if (!lobby.players.size) {
    lobbies.delete(lobby.id);
    return;
  }
  if (lobby.hostId === client.id) {
    lobby.hostId = lobby.players.keys().next().value;
    lobby.state = 'lobby';
    lobby.bossId = null;
    lobby.bossHp = 0;
    broadcastLobby(lobby, { t: 'host', hostId: lobby.hostId });
  }
  refreshPlayers(lobby);
}

function dropClient(client) {
  if (!client || client.dropped) return;
  client.dropped = true;
  leaveLobby(client);
  clients.delete(client.id);
}

function handleMessage(client, raw) {
  let msg = null;
  try {
    msg = JSON.parse(raw);
  } catch (error) {
    return;
  }
  if (!msg || typeof msg !== 'object') return;
  const t = msg.t;
  if (process.env.MP_DEBUG === '1') console.log('WS <-', t);

  if (t === 'hello') {
    client.name = sanitizeText(msg.name, 16) || 'Игрок';
    wsSend(client, { t: 'hello', id: client.id, name: client.name });
    sendLobbies(client);
    return;
  }

  if (t === 'list') {
    sendLobbies(client);
    return;
  }

  if (t === 'create') {
    if (client.lobbyId) leaveLobby(client);
    const name = sanitizeText(msg.name, 24) || ('Лобби ' + (lobbySeq + 1));
    lobbySeq += 1;
    const lobby = {
      id: shortId(),
      name: name,
      passwordHash: passwordHash(msg.password),
      maxPlayers: Math.max(2, Math.min(MAX_PLAYERS, parseInt(msg.maxPlayers, 10) || 4)),
      hostId: client.id,
      players: new Map(),
      state: 'lobby',
      bossId: null,
      bossHp: 0,
      bossMaxHp: 0
    };
    lobby.players.set(client.id, client);
    client.lobbyId = lobby.id;
    client.ready = true;
    lobbies.set(lobby.id, lobby);
    wsSend(client, lobbyPayload(lobby, client));
    refreshPlayers(lobby);
    sendLobbies(client);
    return;
  }

  if (t === 'join') {
    const lobby = lobbies.get(String(msg.id || ''));
    if (!lobby) {
      wsSend(client, { t: 'error', message: 'Лобби не найдено' });
      return;
    }
    if (lobby.players.size >= lobby.maxPlayers) {
      wsSend(client, { t: 'error', message: 'Лобби заполнено' });
      return;
    }
    if (lobby.passwordHash && lobby.passwordHash !== passwordHash(msg.password)) {
      wsSend(client, { t: 'error', message: 'Неверный пароль' });
      return;
    }
    if (client.lobbyId && client.lobbyId !== lobby.id) leaveLobby(client);
    lobby.players.set(client.id, client);
    client.lobbyId = lobby.id;
    client.ready = lobby.state === 'game';
    wsSend(client, lobbyPayload(lobby, client));
    refreshPlayers(lobby);
    if (lobby.state === 'game' && lobby.bossId) {
      wsSend(client, {
        t: 'started',
        bossId: lobby.bossId,
        bossHp: lobby.bossHp,
        bossMaxHp: lobby.bossMaxHp
      });
    }
    return;
  }

  if (t === 'leave') {
    leaveLobby(client);
    wsSend(client, { t: 'left' });
    sendLobbies(client);
    return;
  }

  const lobby = client.lobbyId ? lobbies.get(client.lobbyId) : null;
  if (!lobby) return;

  if (t === 'ready') {
    client.ready = !!msg.ready;
    refreshPlayers(lobby);
    return;
  }

  if (t === 'chat') {
    const now = Date.now();
    if (now - (client.lastChat || 0) < 700) return;
    client.lastChat = now;
    const text = sanitizeText(msg.text, 140);
    if (!text) return;
    broadcastLobby(lobby, { t: 'chat', from: client.name, text: text });
    return;
  }

  if (t === 'kick') {
    if (lobby.hostId !== client.id) return;
    const target = lobby.players.get(String(msg.playerId || ''));
    if (!target || target.id === client.id) return;
    wsSend(target, { t: 'error', message: 'Хост исключил вас из лобби' });
    target.lobbyId = null;
    target.state = null;
    lobby.players.delete(target.id);
    wsSend(target, { t: 'left' });
    refreshPlayers(lobby);
    return;
  }

  if (t === 'start') {
    if (lobby.hostId !== client.id) {
      wsSend(client, { t: 'error', message: 'Начать бой может только хост' });
      return;
    }
    const bossId = sanitizeText(msg.bossId, 40);
    if (!bossId) return;
    lobby.state = 'game';
    lobby.bossId = bossId;
    lobby.bossMaxHp = Math.max(1, Math.min(10000000, parseInt(msg.maxHp, 10) || 1000));
    lobby.bossHp = lobby.bossMaxHp;
    broadcastLobby(lobby, {
      t: 'started',
      bossId: bossId,
      bossHp: lobby.bossHp,
      bossMaxHp: lobby.bossMaxHp
    });
    refreshPlayers(lobby);
    return;
  }

  if (t === 'damage') {
    if (lobby.state !== 'game') return;
    const amount = Math.max(0, Math.min(1000000, Math.round(Number(msg.amount) || 0)));
    if (!amount) return;
    lobby.bossHp = Math.max(0, lobby.bossHp - amount);
    broadcastLobby(lobby, { t: 'bossHp', hp: lobby.bossHp, maxHp: lobby.bossMaxHp });
    if (lobby.bossHp <= 0) {
      lobby.state = 'lobby';
      lobby.bossId = null;
      broadcastLobby(lobby, { t: 'bossDead' });
      refreshPlayers(lobby);
    }
    return;
  }

  if (t === 'state') {
    if (lobby.state !== 'game') return;
    client.state = {
      id: client.id,
      x: Number(msg.x) || 0,
      y: Number(msg.y) || 0,
      z: Number(msg.z) || 0,
      yaw: Number(msg.yaw) || 0,
      weapon: sanitizeText(msg.weapon, 8),
      hp: Math.max(0, Math.min(999, Math.round(Number(msg.hp) || 0)))
    };
  }
}

// Рассылка позиций игроков в идущих лобби.
setInterval(function () {
  lobbies.forEach(function (lobby) {
    if (lobby.state !== 'game') return;
    const states = [];
    lobby.players.forEach(function (member) {
      if (member.state) states.push(member.state);
    });
    if (!states.length) return;
    broadcastLobby(lobby, { t: 'state', players: states });
  });
}, Math.round(1000 / STATE_HZ));

function startListening(port) {
  activePort = port;
  server.listen(port);
}

server.on('listening', function () {
  const url = 'http://127.0.0.1:' + activePort + '/';
  const pretty = 'http://localhost:' + activePort + '/';
  const lan = lanAddresses();
  console.log('');
  console.log('  ==============================================');
  console.log('   MR BEAST: БОСС-РАШ — запущен');
  console.log('   ' + url);
  console.log('   ' + pretty);
  if (lan.length) {
    console.log('   --- С телефон (та же Wi-Fi сеть) ---');
    lan.forEach(function (item) {
      console.log('   http://' + item.address + ':' + activePort + '/   (' + item.name + ')');
    });
  } else {
    console.log('   Локальная сеть не найдена: подключите Wi-Fi/Ethernet.');
  }
  console.log('   Если телефон не открывает — разрешите порт ' + activePort + ':');
  console.log('   запустите open_firewall.bat от имени администратора.');
  console.log('   Ctrl+C или закрыть окно — остановить сервер');
  console.log('  ==============================================');
  console.log('   МУЛЬТИПЛЕЕР: ' + url + '?mp=1');
  if (lan.length) {
    const inviteWs = 'ws://' + lan[0].address + ':' + activePort;
    console.log('   ПРИГЛАШЕНИЕ: http://' + lan[0].address + ':' + activePort +
      '/?mp=1&server=' + encodeURIComponent(inviteWs));
  }
  console.log('   Лобби живут, пока открыто это окно.');
  console.log('  ==============================================');
  console.log('');

  if (process.env.LAN === '0') return;
  const openUrl = process.env.MP_OPEN === '1' ? url + '?mp=1' : url;
  const cmd = process.platform === 'win32'
    ? 'start "" "' + openUrl + '"'
    : (process.platform === 'darwin' ? 'open "' + openUrl + '"' : 'xdg-open "' + openUrl + '"');
  exec(cmd, function (error) {
    if (error) console.log('Открой браузер вручную: ' + openUrl);
  });
});

server.on('error', function (error) {
  if (error.code === 'EADDRINUSE' && portTries < MAX_PORT_TRIES) {
    portTries += 1;
    const next = activePort + 1;
    console.log('Порт ' + activePort + ' занят — пробую ' + next + '…');
    setTimeout(function () { startListening(next); }, 200);
    return;
  }
  if (error.code === 'EADDRINUSE') {
    console.error('Все порты ' + PORT + '…' + activePort + ' заняты. Закрой другие окна сервера.');
  } else {
    console.error(error);
  }
  process.exit(1);
});

startListening(PORT);
