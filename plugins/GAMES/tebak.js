async function handle(sock, messageInfo) {
  const { remoteJid, message } = messageInfo;
  const text = [
    'DAFTAR PERMAINAN TEBAK',
    '• .tebakangka',
    '• .tebakbendera',
    '• .tebakbom',
    '• .tebakgambar',
    '• .tebakhewan',
    '• .tebakkalimat',
    '• .tebakkata',
    '• .tebaklagu',
    '• .tebaklirik',
    '• .tebakpemainbola',
    '',
    'Gunakan perintah khusus untuk memulai permainan.',
  ].join('\n');
  await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

export default { handle, Commands: ['tebak'], OnlyPremium: false, OnlyOwner: false };
