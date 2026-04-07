/**
 * ClientFlow 自動備份腳本
 * 功能：將 SQLite 資料庫自動備份到雲端同步資料夾
 * 支援：OneDrive / Google Drive / Dropbox（任何同步資料夾皆可）
 */

import { copyFileSync, mkdirSync, existsSync, readdirSync, unlinkSync, statSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import os from 'os';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ==================== 備份配置 ====================

// 資料庫來源
const DB_PATH = path.join(__dirname, 'data', 'clientflow.db');

// 雲端備份目的地（自動偵測常見雲端同步資料夾）
function detectCloudFolder() {
  const home = os.homedir();
  const candidates = [
    // OneDrive
    path.join(home, 'OneDrive', 'ClientFlow_Backup'),
    path.join(home, 'OneDrive - Personal', 'ClientFlow_Backup'),
    // Google Drive
    path.join(home, 'Google Drive', 'ClientFlow_Backup'),
    path.join(home, 'GoogleDrive', 'ClientFlow_Backup'),
    // Dropbox
    path.join(home, 'Dropbox', 'ClientFlow_Backup'),
    // iCloud (Windows)
    path.join(home, 'iCloudDrive', 'ClientFlow_Backup'),
  ];

  // 檢查上層雲端資料夾是否存在
  for (const candidate of candidates) {
    const parentDir = path.dirname(candidate);
    if (existsSync(parentDir)) {
      console.log(`  ☁️  偵測到雲端同步資料夾: ${parentDir}`);
      return candidate;
    }
  }

  // 若無雲端同步，退回本地備份
  const localBackup = path.join(__dirname, 'backups');
  console.log(`  📁 未偵測到雲端同步資料夾，使用本地備份: ${localBackup}`);
  return localBackup;
}

// 保留備份數量
const MAX_BACKUPS = 30; // 保留最近 30 個備份

// ==================== 備份邏輯 ====================

function backup() {
  console.log(`\n  ===== ClientFlow 資料庫備份 =====`);
  console.log(`  ⏰ 時間: ${new Date().toLocaleString('zh-TW')}`);

  // 檢查資料庫檔案
  if (!existsSync(DB_PATH)) {
    console.error(`  ❌ 找不到資料庫: ${DB_PATH}`);
    process.exit(1);
  }

  const dbSize = statSync(DB_PATH).size;
  console.log(`  📦 資料庫大小: ${(dbSize / 1024).toFixed(1)} KB`);

  // 決定備份資料夾
  const backupDir = detectCloudFolder();

  // 建立備份資料夾
  if (!existsSync(backupDir)) {
    mkdirSync(backupDir, { recursive: true });
    console.log(`  📂 建立備份資料夾: ${backupDir}`);
  }

  // 生成備份檔名 (含時間戳)
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const backupName = `clientflow_${timestamp}.db`;
  const backupPath = path.join(backupDir, backupName);

  // 同時保存一份 "最新版" (方便快速還原)
  const latestPath = path.join(backupDir, 'clientflow_latest.db');

  try {
    // 複製資料庫
    copyFileSync(DB_PATH, backupPath);
    copyFileSync(DB_PATH, latestPath);

    // 也備份 WAL 和 SHM 檔案（如果存在）
    const walPath = DB_PATH + '-wal';
    const shmPath = DB_PATH + '-shm';
    if (existsSync(walPath)) copyFileSync(walPath, backupPath + '-wal');
    if (existsSync(shmPath)) copyFileSync(shmPath, backupPath + '-shm');

    console.log(`  ✅ 備份成功: ${backupName}`);
    console.log(`  ✅ 最新版更新: clientflow_latest.db`);
    console.log(`  📍 備份位置: ${backupDir}`);
  } catch (err) {
    console.error(`  ❌ 備份失敗: ${err.message}`);
    process.exit(1);
  }

  // 清理舊備份（保留最近 MAX_BACKUPS 個）
  try {
    const backups = readdirSync(backupDir)
      .filter(f => f.startsWith('clientflow_') && f.endsWith('.db') && f !== 'clientflow_latest.db')
      .sort()
      .reverse();

    if (backups.length > MAX_BACKUPS) {
      const toDelete = backups.slice(MAX_BACKUPS);
      toDelete.forEach(f => {
        unlinkSync(path.join(backupDir, f));
        // 也清理 WAL/SHM
        const walF = path.join(backupDir, f + '-wal');
        const shmF = path.join(backupDir, f + '-shm');
        if (existsSync(walF)) unlinkSync(walF);
        if (existsSync(shmF)) unlinkSync(shmF);
      });
      console.log(`  🗑️  清理舊備份: 刪除 ${toDelete.length} 個過期備份`);
    }

    console.log(`  📊 備份總數: ${Math.min(backups.length, MAX_BACKUPS)} / ${MAX_BACKUPS}`);
  } catch (err) {
    console.warn(`  ⚠️  清理舊備份失敗: ${err.message}`);
  }

  console.log(`  ===== 備份完成 =====\n`);
}

// ==================== 排程模式 ====================

const args = process.argv.slice(2);

if (args.includes('--schedule')) {
  // 排程模式：每 4 小時自動備份一次
  const INTERVAL_HOURS = 4;
  console.log(`\n  ⏱️  ClientFlow 自動備份已啟動`);
  console.log(`  📅 備份頻率: 每 ${INTERVAL_HOURS} 小時`);
  console.log(`  🛑 按 Ctrl+C 停止\n`);

  // 立即執行一次
  backup();

  // 設定定時
  setInterval(backup, INTERVAL_HOURS * 60 * 60 * 1000);
} else {
  // 單次備份
  backup();
}
