/**
 * กล่องรับรูปภาพ → Google Drive
 * ใส่ ID ของโฟลเดอร์ Google Drive ที่จะเก็บรูป
 * (ดูได้จากลิงก์โฟลเดอร์: https://drive.google.com/drive/folders/【ID อยู่ตรงนี้】)
 */
const FOLDER_ID = '1LmgKVF_OB19S_C-XyFecjwtystVGZq9Q';

// ขนาดไฟล์สูงสุดต่อรูป (MB)
const MAX_MB = 20;

// แยกโฟลเดอร์ย่อยตามชื่อคนส่ง (true) หรือเก็บรวมในโฟลเดอร์เดียว (false)
const SUBFOLDER_PER_SENDER = true;

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('กล่องรับรูปภาพ')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * รับไฟล์จากหน้าเว็บ (base64) แล้วบันทึกลง Drive
 * สคริปต์ทำงานในนามเจ้าของ คนส่งจึงเข้าถึงโฟลเดอร์ไม่ได้
 */
function uploadFile(data) {
  if (!data || !data.base64 || !data.type) throw new Error('ข้อมูลไม่ครบ');
  if (!/^image\//.test(data.type)) throw new Error('รับเฉพาะไฟล์รูปภาพ');

  const bytes = Utilities.base64Decode(data.base64);
  if (bytes.length > MAX_MB * 1024 * 1024) throw new Error('ไฟล์ใหญ่เกิน ' + MAX_MB + ' MB');

  const sender = clean_(data.sender) || 'ไม่ระบุชื่อ';
  const original = clean_(data.name) || 'image';
  const stamp = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMdd-HHmmss');
  const fileName = stamp + '_' + sender + '_' + original;

  const root = DriveApp.getFolderById(FOLDER_ID);
  const folder = SUBFOLDER_PER_SENDER ? getOrCreateFolder_(root, sender) : root;

  const blob = Utilities.newBlob(bytes, data.type, fileName);
  folder.createFile(blob);
  return { ok: true };
}

function getOrCreateFolder_(parent, name) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const it = parent.getFoldersByName(name);
    return it.hasNext() ? it.next() : parent.createFolder(name);
  } finally {
    lock.releaseLock();
  }
}

// ตัดอักขระที่ใช้ในชื่อไฟล์ไม่ได้ และจำกัดความยาว
function clean_(s) {
  return String(s || '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}
