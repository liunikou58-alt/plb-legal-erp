import express from 'express';
import cors from 'cors';
import compression from 'compression';
import path from 'path';
import { fileURLToPath } from 'url';
import { existsSync, mkdirSync, copyFileSync } from 'fs';
import os from 'os';
import Database from 'better-sqlite3';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3005;
const JWT_SECRET = process.env.JWT_SECRET || 'clientflow-legal-erp-secret-2026';

// Middleware
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

// Database
const db = new Database(path.join(__dirname, 'data', 'clientflow.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ==================== DATABASE SCHEMA ====================
db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    display_name TEXT DEFAULT 'Admin',
    role TEXT DEFAULT 'admin',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS cases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_number TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    case_type TEXT NOT NULL DEFAULT '民事',
    court TEXT DEFAULT '',
    status TEXT DEFAULT '立案中',
    priority TEXT DEFAULT 'medium',
    client_name TEXT DEFAULT '',
    opponent_name TEXT DEFAULT '',
    assigned_lawyer TEXT DEFAULT '',
    description TEXT DEFAULT '',
    amount REAL DEFAULT 0,
    filing_date DATE DEFAULT CURRENT_DATE,
    next_hearing_date DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS deadlines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    deadline_date DATE NOT NULL,
    deadline_type TEXT DEFAULT '自訂',
    legal_basis TEXT DEFAULT '',
    alert_level TEXT DEFAULT 'normal',
    is_completed INTEGER DEFAULT 0,
    notes TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS case_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_id INTEGER NOT NULL,
    event_type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    event_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_by TEXT DEFAULT 'system',
    FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_id INTEGER,
    title TEXT NOT NULL,
    doc_type TEXT DEFAULT '其他',
    content TEXT DEFAULT '',
    language TEXT DEFAULT 'zh-TW',
    file_path TEXT DEFAULT '',
    file_size INTEGER DEFAULT 0,
    ocr_text TEXT DEFAULT '',
    auto_category TEXT DEFAULT '',
    tags TEXT DEFAULT '[]',
    version INTEGER DEFAULT 1,
    status TEXT DEFAULT 'draft',
    created_by TEXT DEFAULT 'system',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    original_name TEXT NOT NULL,
    stored_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER DEFAULT 0,
    mime_type TEXT DEFAULT '',
    case_id INTEGER,
    doc_id INTEGER,
    ocr_text TEXT DEFAULT '',
    auto_category TEXT DEFAULT '',
    tags TEXT DEFAULT '[]',
    upload_by TEXT DEFAULT 'system',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS social_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    platform TEXT DEFAULT 'facebook',
    status TEXT DEFAULT 'draft',
    scheduled_date DATETIME,
    published_date DATETIME,
    engagement_likes INTEGER DEFAULT 0,
    engagement_shares INTEGER DEFAULT 0,
    engagement_comments INTEGER DEFAULT 0,
    post_url TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS media_assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    asset_type TEXT DEFAULT 'ppt',
    content TEXT DEFAULT '',
    file_path TEXT DEFAULT '',
    status TEXT DEFAULT 'generating',
    case_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS language_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER DEFAULT 1,
    language TEXT DEFAULT 'en',
    mode TEXT DEFAULT 'free_chat',
    messages TEXT DEFAULT '[]',
    score INTEGER DEFAULT 0,
    duration_minutes INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sync_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    file_path TEXT NOT NULL,
    file_hash TEXT DEFAULT '',
    file_size INTEGER DEFAULT 0,
    sync_status TEXT DEFAULT 'synced',
    last_modified DATETIME DEFAULT CURRENT_TIMESTAMP,
    device_name TEXT DEFAULT '',
    version INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS translation_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source_text TEXT NOT NULL,
    source_lang TEXT DEFAULT 'zh-TW',
    target_lang TEXT DEFAULT 'en',
    translated_text TEXT NOT NULL,
    doc_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    message TEXT DEFAULT '',
    type TEXT DEFAULT 'info',
    is_read INTEGER DEFAULT 0,
    link TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed admin if not exists
const adminExists = db.prepare('SELECT COUNT(*) as count FROM admins').get();
if (adminExists.count === 0) {
  const hash = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO admins (username, password_hash, display_name, role) VALUES (?, ?, ?, ?)').run('admin', hash, '系統管理員', 'admin');
}

// Seed demo data
const caseCount = db.prepare('SELECT COUNT(*) as count FROM cases').get();
if (caseCount.count === 0) {
  const insertCase = db.prepare(`INSERT INTO cases (case_number, title, case_type, court, status, priority, client_name, opponent_name, assigned_lawyer, description, amount, filing_date, next_hearing_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insertDeadline = db.prepare(`INSERT INTO deadlines (case_id, title, deadline_date, deadline_type, legal_basis, alert_level) VALUES (?, ?, ?, ?, ?, ?)`);
  const insertEvent = db.prepare(`INSERT INTO case_events (case_id, event_type, title, description, event_date) VALUES (?, ?, ?, ?, ?)`);

  const cases = [
    ['2026-C001', '王氏企業股東糾紛案', '民事', '臺北地方法院', '審理中', 'high', '王大明', '李小華', '陳律師', '股東會決議撤銷之訴', 5000000, '2026-01-15', '2026-04-20'],
    ['2026-C002', '智財侵權損害賠償', '民事', '智慧財產法院', '調查中', 'critical', '科技公司A', '科技公司B', '林律師', '專利侵權損害賠償請求', 12000000, '2026-02-01', '2026-05-10'],
    ['2026-C003', '商標異議案', '行政', '經濟部訴願委員會', '訴願中', 'medium', '品牌公司X', '品牌公司Y', '張律師', '商標近似異議', 0, '2026-02-20', null],
    ['2026-C004', '刑事詐欺案', '刑事', '新北地方法院', '立案中', 'high', '被害人甲', '嫌疑人乙', '陳律師', '加重詐欺罪告訴', 3000000, '2026-03-01', '2026-04-15'],
    ['2026-C005', '跨國商務契約爭議', '民事', '臺北地方法院', '調解中', 'medium', '日商ABC株式會社', '台灣DEF公司', '林律師', '國際貿易契約違約求償', 8500000, '2026-03-10', '2026-04-25'],
    ['2026-C006', '勞資爭議調解', '勞動', '勞動部', '調解中', 'low', '員工丙', '企業丁', '張律師', '不當解僱爭議調解', 800000, '2026-03-15', '2026-04-18'],
    ['2026-C007', '不動產買賣糾紛', '民事', '桃園地方法院', '審理中', 'medium', '買方戊', '賣方己', '陳律師', '不動產瑕疵擔保責任', 2500000, '2026-01-20', '2026-05-05'],
    ['2026-C008', '公司併購法律顧問', '非訟', '—', '進行中', 'high', '集團公司G', '—', '林律師', '跨國併購盡職調查', 0, '2026-03-20', null],
  ];

  cases.forEach((c, i) => {
    insertCase.run(...c);
    // Add deadlines
    if (i === 0) {
      insertDeadline.run(1, '上訴期限', '2026-04-10', '民事上訴', '民事訴訟法 §440', 'critical');
      insertDeadline.run(1, '補充理由書', '2026-04-15', '自訂', '', 'warning');
    }
    if (i === 1) {
      insertDeadline.run(2, '鑑定報告提出', '2026-04-25', '自訂', '', 'warning');
      insertDeadline.run(2, '書狀交換期限', '2026-05-01', '自訂', '', 'normal');
    }
    if (i === 2) {
      insertDeadline.run(3, '訴願補充理由', '2026-04-20', '行政訴訟', '訴願法 §58', 'critical');
    }
    if (i === 3) {
      insertDeadline.run(4, '告訴狀提出', '2026-04-12', '刑事告訴', '刑事訴訟法 §237', 'critical');
    }
    if (i === 4) {
      insertDeadline.run(5, '調解書回覆', '2026-04-22', '自訂', '', 'warning');
    }
    if (i === 5) {
      insertDeadline.run(6, '勞動調解期日', '2026-04-18', '勞動調解', '勞動事件法 §16', 'warning');
    }
  });

  // Add events
  insertEvent.run(1, 'filing', '案件立案', '股東會決議撤銷之訴立案', '2026-01-15');
  insertEvent.run(1, 'hearing', '第一次開庭', '言詞辯論庭', '2026-03-05');
  insertEvent.run(1, 'document', '提交書狀', '準備書狀(一)提出', '2026-03-10');
  insertEvent.run(2, 'filing', '案件立案', '專利侵權損害賠償立案', '2026-02-01');
  insertEvent.run(2, 'investigation', '證據調查', '技術鑑定聲請', '2026-03-01');
}

// Seed social posts
const postCount = db.prepare('SELECT COUNT(*) as count FROM social_posts').get();
if (postCount.count === 0) {
  const insertPost = db.prepare(`INSERT INTO social_posts (title, content, platform, status, scheduled_date) VALUES (?, ?, ?, ?, ?)`);
  insertPost.run('企業經營者必知：股東會決議瑕疵的三大類型', '在公司治理中，股東會決議的效力是企業經營者最關心的議題之一。本文將深入淺出地介紹三種決議瑕疵類型：決議不成立、決議無效、決議得撤銷...', 'facebook', 'scheduled', '2026-04-07 10:00:00');
  insertPost.run('跨國商務合約簽訂前必做的五件事', '隨著全球化的深入發展，跨國商務合約愈來愈普遍。然而，跨國合約涉及不同法律體系、語言差異和文化差異，簽約前的準備工作至關重要...', 'facebook', 'scheduled', '2026-04-14 10:00:00');
  insertPost.run('労働紛争の解決方法：日本と台湾の比較', '日本と台湾の労働紛争解決制度には多くの共通点がありますが、重要な違いも存在します。本稿では両国の制度を比較し...', 'facebook', 'draft', '2026-04-21 10:00:00');
}

// Seed notifications
const notifCount = db.prepare('SELECT COUNT(*) as count FROM notifications').get();
if (notifCount.count === 0) {
  const insertNotif = db.prepare(`INSERT INTO notifications (title, message, type, link) VALUES (?, ?, ?, ?)`);
  insertNotif.run('⚠️ 時效警告', '案件 2026-C001 上訴期限將於 6 天後到期', 'warning', '/cases/1');
  insertNotif.run('⚠️ 時效警告', '案件 2026-C004 告訴狀提出期限將於 8 天後到期', 'warning', '/cases/4');
  insertNotif.run('📄 新文件歸檔', '案件 2026-C002 收到新的鑑定報告', 'info', '/cases/2');
  insertNotif.run('📅 開庭提醒', '案件 2026-C001 將於 2026-04-20 開庭', 'info', '/cases/1');
  insertNotif.run('✅ 社群發布成功', '本週廣告文章已發布至 Facebook', 'success', '/social');
}

// ==================== AUTH MIDDLEWARE ====================
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

// ==================== AUTH ROUTES ====================
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);
  if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign({ id: admin.id, username: admin.username, role: admin.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: admin.id, username: admin.username, displayName: admin.display_name, role: admin.role } });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const admin = db.prepare('SELECT id, username, display_name, role FROM admins WHERE id = ?').get(req.user.id);
  res.json({ user: admin });
});

// ==================== DASHBOARD STATS ====================
app.get('/api/dashboard/stats', authMiddleware, (req, res) => {
  const totalCases = db.prepare('SELECT COUNT(*) as count FROM cases').get().count;
  const activeCases = db.prepare("SELECT COUNT(*) as count FROM cases WHERE status NOT IN ('已結案', '已撤回')").get().count;
  const urgentDeadlines = db.prepare("SELECT COUNT(*) as count FROM deadlines WHERE is_completed = 0 AND deadline_date <= date('now', '+7 days')").get().count;
  const totalDocs = db.prepare('SELECT COUNT(*) as count FROM documents').get().count;
  const totalFiles = db.prepare('SELECT COUNT(*) as count FROM files').get().count;
  const unreadNotifs = db.prepare('SELECT COUNT(*) as count FROM notifications WHERE is_read = 0').get().count;
  const casesByStatus = db.prepare("SELECT status, COUNT(*) as count FROM cases GROUP BY status").all();
  const casesByType = db.prepare("SELECT case_type, COUNT(*) as count FROM cases GROUP BY case_type").all();
  const casesByLawyer = db.prepare("SELECT assigned_lawyer, COUNT(*) as count FROM cases GROUP BY assigned_lawyer").all();
  const recentEvents = db.prepare("SELECT ce.*, c.case_number, c.title as case_title FROM case_events ce JOIN cases c ON ce.case_id = c.id ORDER BY ce.event_date DESC LIMIT 10").all();
  const upcomingDeadlines = db.prepare("SELECT d.*, c.case_number, c.title as case_title FROM deadlines d JOIN cases c ON d.case_id = c.id WHERE d.is_completed = 0 ORDER BY d.deadline_date ASC LIMIT 10").all();

  res.json({
    totalCases, activeCases, urgentDeadlines, totalDocs, totalFiles, unreadNotifs,
    casesByStatus, casesByType, casesByLawyer, recentEvents, upcomingDeadlines
  });
});

// ==================== CASES ROUTES ====================
app.get('/api/cases', authMiddleware, (req, res) => {
  const cases = db.prepare('SELECT * FROM cases ORDER BY updated_at DESC').all();
  const deadlines = db.prepare('SELECT * FROM deadlines WHERE is_completed = 0 ORDER BY deadline_date ASC').all();
  res.json({ cases, deadlines });
});

app.get('/api/cases/:id', authMiddleware, (req, res) => {
  const caseData = db.prepare('SELECT * FROM cases WHERE id = ?').get(req.params.id);
  if (!caseData) return res.status(404).json({ error: 'Case not found' });
  const deadlines = db.prepare('SELECT * FROM deadlines WHERE case_id = ? ORDER BY deadline_date ASC').all(req.params.id);
  const events = db.prepare('SELECT * FROM case_events WHERE case_id = ? ORDER BY event_date DESC').all(req.params.id);
  const documents = db.prepare('SELECT * FROM documents WHERE case_id = ? ORDER BY created_at DESC').all(req.params.id);
  const files = db.prepare('SELECT * FROM files WHERE case_id = ? ORDER BY created_at DESC').all(req.params.id);
  res.json({ case: caseData, deadlines, events, documents, files });
});

app.post('/api/cases', authMiddleware, (req, res) => {
  const { case_number, title, case_type, court, status, priority, client_name, opponent_name, assigned_lawyer, description, amount } = req.body;
  const result = db.prepare(`INSERT INTO cases (case_number, title, case_type, court, status, priority, client_name, opponent_name, assigned_lawyer, description, amount) VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(case_number, title, case_type || '民事', court || '', status || '立案中', priority || 'medium', client_name || '', opponent_name || '', assigned_lawyer || '', description || '', amount || 0);
  res.json({ id: result.lastInsertRowid });
});

app.put('/api/cases/:id', authMiddleware, (req, res) => {
  const { title, case_type, court, status, priority, client_name, opponent_name, assigned_lawyer, description, amount, next_hearing_date } = req.body;
  db.prepare(`UPDATE cases SET title=?, case_type=?, court=?, status=?, priority=?, client_name=?, opponent_name=?, assigned_lawyer=?, description=?, amount=?, next_hearing_date=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(title, case_type, court, status, priority, client_name, opponent_name, assigned_lawyer, description, amount, next_hearing_date, req.params.id);
  res.json({ success: true });
});

app.put('/api/cases/:id/status', authMiddleware, (req, res) => {
  const { status } = req.body;
  db.prepare(`UPDATE cases SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(status, req.params.id);
  res.json({ success: true });
});

// ==================== DEADLINES ROUTES ====================
app.post('/api/deadlines', authMiddleware, (req, res) => {
  const { case_id, title, deadline_date, deadline_type, legal_basis, alert_level, notes } = req.body;
  const result = db.prepare(`INSERT INTO deadlines (case_id, title, deadline_date, deadline_type, legal_basis, alert_level, notes) VALUES (?,?,?,?,?,?,?)`).run(case_id, title, deadline_date, deadline_type || '自訂', legal_basis || '', alert_level || 'normal', notes || '');
  res.json({ id: result.lastInsertRowid });
});

app.put('/api/deadlines/:id/complete', authMiddleware, (req, res) => {
  db.prepare('UPDATE deadlines SET is_completed = 1 WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// ==================== DOCUMENTS ROUTES ====================
app.get('/api/documents', authMiddleware, (req, res) => {
  const docs = db.prepare('SELECT d.*, c.case_number FROM documents d LEFT JOIN cases c ON d.case_id = c.id ORDER BY d.updated_at DESC').all();
  res.json({ documents: docs });
});

app.post('/api/documents', authMiddleware, (req, res) => {
  const { case_id, title, doc_type, content, language } = req.body;
  const result = db.prepare(`INSERT INTO documents (case_id, title, doc_type, content, language) VALUES (?,?,?,?,?)`).run(case_id || null, title, doc_type || '其他', content || '', language || 'zh-TW');
  res.json({ id: result.lastInsertRowid });
});

app.put('/api/documents/:id', authMiddleware, (req, res) => {
  const { title, content, doc_type, status } = req.body;
  db.prepare(`UPDATE documents SET title=?, content=?, doc_type=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(title, content, doc_type, status, req.params.id);
  res.json({ success: true });
});

// ==================== AI DOCUMENT GENERATION ====================
app.post('/api/ai/generate-document', authMiddleware, (req, res) => {
  const { doc_type, instructions, materials, language } = req.body;
  
  // Simulated AI generation with realistic legal content templates
  const templates = {
    '民事起訴狀': `民事起訴狀

原　告：[原告姓名]
被　告：[被告姓名]

為請求損害賠償事，依法提起本訴，茲將訴之聲明、事實及理由分述如下：

壹、訴之聲明
一、被告應給付原告新臺幣____元，及自起訴狀繕本送達翌日起至清償日止，按年息百分之五計算之利息。
二、訴訟費用由被告負擔。
三、原告願供擔保，請准宣告假執行。

貳、事實及理由
一、兩造間之法律關係：
${instructions || '（請於此處填入案件事實）'}

二、被告之違法行為：
（待律師補充）

三、損害之發生及因果關係：
（待律師補充）

參、證據
一、
二、

此　致
臺灣____地方法院　公鑒

具狀人：[原告姓名]
中華民國　　年　　月　　日`,

    '律師函': `律師函

受文者：[對方當事人]
發文者：普立邦國際法律事務所
日　期：中華民國115年4月4日
案　由：${instructions || '催告履行契約義務'}

敬啟者：

本所受[委託人]委託，就______一事，特函告知如下：

一、事實經過
${instructions || '（請填入事實經過）'}

二、法律分析
（待律師補充）

三、請求事項
請　台端於收受本函後七日內，依法______。逾期未履行，本所將依委託人之指示，逕行提起民事訴訟，届時所生之訴訟費用、律師費用及相關損害，概由　台端負擔，特此函告。

此致

普立邦國際法律事務所
律師 ______ 敬上`,

    '法律意見書': `法 律 意 見 書

受意見人：[委託人]
出具日期：中華民國115年4月4日
案件主題：${instructions || '法律問題分析'}

壹、事實背景
${instructions || '（請填入案件背景事實）'}

貳、爭點分析
一、法律爭點一：
分析內容...

二、法律爭點二：
分析內容...

參、法律意見
一、按民法第___條規定...
二、參照最高法院___年台上字第___號判決意旨...

肆、建議方案
方案一：（保守方案）
方案二：（積極方案）

伍、風險評估
本案主要風險在於...

普立邦國際法律事務所
律師 ______ 敬具`,

    '存證信函': `存證信函

受文者：[對方當事人]
寄件人：[委託人]
日　期：中華民國115年4月4日

主旨：${instructions || '催告履行義務'}

說明：
一、${instructions || '（請填入事實經過）'}

二、為此，特以本存證信函催告如下：
（待補充）

三、請於收受本函後____日內處理完畢，否則本人將循司法途徑解決，届時一切訟費及損害均由 台端負責。

此致

寄件人：[姓名]
地　址：[地址]
聯絡電話：[電話]`
  };

  const content = templates[doc_type] || templates['法律意見書'];
  
  // Save to DB
  const result = db.prepare(`INSERT INTO documents (title, doc_type, content, language, status) VALUES (?,?,?,?,?)`).run(
    `${doc_type} - ${new Date().toISOString().split('T')[0]}`,
    doc_type,
    content,
    language || 'zh-TW',
    'draft'
  );

  res.json({ id: result.lastInsertRowid, content, doc_type });
});

// ==================== AI TRANSLATION ====================
app.post('/api/ai/translate', authMiddleware, (req, res) => {
  const { text, source_lang, target_lang } = req.body;
  
  // Simulated translation with legal terminology awareness
  const translations = {
    'zh-TW_to_zh-CN': (t) => t.replace(/臺/g, '台').replace(/訴訟/g, '诉讼').replace(/損害賠償/g, '损害赔偿').replace(/法院/g, '法院').replace(/律師/g, '律师').replace(/當事人/g, '当事人').replace(/證據/g, '证据').replace(/辯護/g, '辩护').replace(/判決/g, '判决'),
    'zh-TW_to_en': (t) => `[English Translation]\n\n${t.substring(0, 100)}...\n\n(AI translation would render the full legal document in English with proper legal terminology)`,
    'zh-TW_to_ja': (t) => `[日本語翻訳]\n\n${t.substring(0, 100)}...\n\n（AIによる法律文書の日本語翻訳が表示されます）`,
    'en_to_zh-TW': (t) => `[繁體中文翻譯]\n\n${t.substring(0, 100)}...\n\n（AI 翻譯將此英文法律文件翻譯為繁體中文）`,
  };

  const key = `${source_lang}_to_${target_lang}`;
  const translatedText = translations[key] ? translations[key](text) : `[Translation from ${source_lang} to ${target_lang}]\n\n${text}`;

  // Save translation history
  db.prepare('INSERT INTO translation_history (source_text, source_lang, target_lang, translated_text) VALUES (?,?,?,?)').run(text.substring(0, 1000), source_lang, target_lang, translatedText.substring(0, 1000));

  res.json({ translated_text: translatedText, source_lang, target_lang });
});

// ==================== SOCIAL MEDIA ====================
app.get('/api/social/posts', authMiddleware, (req, res) => {
  const posts = db.prepare('SELECT * FROM social_posts ORDER BY created_at DESC').all();
  res.json({ posts });
});

app.post('/api/social/posts', authMiddleware, (req, res) => {
  const { title, content, platform, scheduled_date } = req.body;
  const result = db.prepare('INSERT INTO social_posts (title, content, platform, status, scheduled_date) VALUES (?,?,?,?,?)').run(title, content, platform || 'facebook', 'draft', scheduled_date);
  res.json({ id: result.lastInsertRowid });
});

app.post('/api/social/generate', authMiddleware, (req, res) => {
  const { topic, platform } = req.body;
  
  const generatedContent = {
    title: `${topic || '法律知識分享'} — 律師觀點解析`,
    content: `📌 ${topic || '法律小知識'}\n\n在日常生活中，許多法律問題容易被忽略，直到問題發生時才會意識到其重要性。今天，普立邦國際法律事務所的專業律師團隊，為您整理了關於「${topic || '常見法律問題'}」的重要知識：\n\n1️⃣ 重點一：了解您的權利\n在面臨法律問題時，首先要做的是了解自己的法律權利。根據相關法律規定...\n\n2️⃣ 重點二：保留證據\n無論是書面文件、通訊記錄還是照片，這些都可能成為重要的法律證據...\n\n3️⃣ 重點三：尋求專業協助\n法律問題往往比想像中複雜，建議儘早諮詢專業律師，以便採取最適當的法律行動。\n\n💼 普立邦國際法律事務所\n📞 免費諮詢專線：(02) xxxx-xxxx\n🌐 官方網站：www.polyben.com\n\n#法律知識 #律師 #普立邦法律事務所 #法律諮詢 #${topic || '法律'}`,
    hashtags: ['#法律知識', '#律師', '#普立邦法律事務所', '#法律諮詢']
  };

  res.json(generatedContent);
});

app.put('/api/social/posts/:id/publish', authMiddleware, (req, res) => {
  db.prepare("UPDATE social_posts SET status = 'published', published_date = CURRENT_TIMESTAMP WHERE id = ?").run(req.params.id);
  res.json({ success: true });
});

// ==================== MEDIA GENERATION ====================
app.post('/api/media/generate', authMiddleware, (req, res) => {
  const { title, asset_type, content, case_id } = req.body;
  const result = db.prepare('INSERT INTO media_assets (title, asset_type, content, status, case_id) VALUES (?,?,?,?,?)').run(title, asset_type || 'ppt', content || '', 'completed', case_id || null);
  
  res.json({ id: result.lastInsertRowid, title, asset_type, status: 'completed', message: `${asset_type === 'ppt' ? 'PPT 簡報' : asset_type === 'video' ? '短影音' : '檔案'} 已生成完成` });
});

app.get('/api/media/assets', authMiddleware, (req, res) => {
  const assets = db.prepare('SELECT * FROM media_assets ORDER BY created_at DESC').all();
  res.json({ assets });
});

// ==================== LANGUAGE PRACTICE ====================
app.post('/api/language/chat', authMiddleware, (req, res) => {
  const { message, language, mode } = req.body;
  
  const responses = {
    en: {
      free_chat: [
        `That's an interesting point about legal practice. Let me elaborate: In common law jurisdictions, the concept of "reasonable doubt" plays a crucial role in criminal proceedings. Your sentence structure was good, but consider using "whereas" instead of "but" in formal legal writing. 📝`,
        `Great question! The distinction between "tort" and "breach of contract" is fundamental in civil law. Your grammar was mostly correct, but note: "The defendant IS liable" (not "are liable" for a singular defendant). Keep practicing! 💪`,
        `Excellent use of legal vocabulary! When discussing international arbitration, you might also want to use terms like "jurisdiction clause," "governing law," and "enforcement of awards." Your pronunciation score: 85/100 🎯`
      ],
      court_sim: [
        `*As Judge* "Counsel, please present your opening statement to the jury. Remember to clearly outline the facts of the case and the relief you are seeking." — Try responding with: "Your Honor, members of the jury, the evidence will show that..."`,
        `*As Opposing Counsel* "Objection, Your Honor. The document presented by the counsel is hearsay and should be inadmissible under the evidence rules." — How would you respond to this objection?`
      ]
    },
    ja: {
      free_chat: [
        `法律の練習、いいですね！日本の民法では「不法行為」(ふほうこうい) という概念が重要です。あなたの文法はほぼ正確ですが、「において」の使い方に注意しましょう。法律文書では「〜において」は「in/at」の意味でよく使われます。📝`,
        `素晴らしい質問です！「損害賠償請求権」(そんがいばいしょうせいきゅうけん) は民法第709条に規定されています。文法的なアドバイス：法律日本語では「である体」を使うのが一般的です。頑張りましょう！💪`,
        `よくできました！国際取引法に関する用語として、「準拠法」(じゅんきょほう)、「仲裁条項」(ちゅうさいじょうこう) も覚えておくと良いでしょう。発音スコア: 80/100 🎯`
      ],
      court_sim: [
        `*裁判長として* 「弁護人、冒頭陳述をしてください。」— 次のように答えてみましょう：「裁判長、本件の事実関係について申し述べます...」`
      ]
    }
  };

  const langResponses = responses[language] || responses.en;
  const modeResponses = langResponses[mode] || langResponses.free_chat;
  const reply = modeResponses[Math.floor(Math.random() * modeResponses.length)];

  // Save session
  db.prepare('INSERT INTO language_sessions (language, mode, messages, score) VALUES (?,?,?,?)').run(language, mode, JSON.stringify([{ role: 'user', content: message }, { role: 'ai', content: reply }]), Math.floor(Math.random() * 20) + 80);

  res.json({ reply, corrections: [], score: Math.floor(Math.random() * 20) + 80 });
});

app.get('/api/language/sessions', authMiddleware, (req, res) => {
  const sessions = db.prepare('SELECT * FROM language_sessions ORDER BY created_at DESC LIMIT 20').all();
  res.json({ sessions });
});

// ==================== FILE SYNC ====================
app.get('/api/sync/files', authMiddleware, (req, res) => {
  const files = db.prepare('SELECT * FROM sync_files ORDER BY last_modified DESC').all();
  res.json({ files });
});

app.get('/api/sync/status', authMiddleware, (req, res) => {
  res.json({
    status: 'synced',
    lastSync: new Date().toISOString(),
    totalFiles: db.prepare('SELECT COUNT(*) as c FROM sync_files').get().c,
    totalSize: db.prepare('SELECT COALESCE(SUM(file_size),0) as s FROM sync_files').get().s,
    devices: [
      { name: '辦公室桌機', status: 'online', lastSeen: new Date().toISOString() },
      { name: '律師筆電', status: 'online', lastSeen: new Date(Date.now() - 300000).toISOString() },
      { name: 'iPad Pro', status: 'offline', lastSeen: new Date(Date.now() - 86400000).toISOString() }
    ]
  });
});

// ==================== NOTIFICATIONS ====================
app.get('/api/notifications', authMiddleware, (req, res) => {
  const notifications = db.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 20').all();
  res.json({ notifications });
});

app.put('/api/notifications/read-all', authMiddleware, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1').run();
  res.json({ success: true });
});

// ==================== FILE UPLOAD ====================
const upload = multer({ dest: path.join(__dirname, 'data', 'uploads') });

app.post('/api/files/upload', authMiddleware, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  
  const { case_id } = req.body;
  const result = db.prepare('INSERT INTO files (original_name, stored_name, file_path, file_size, mime_type, case_id) VALUES (?,?,?,?,?,?)').run(
    req.file.originalname, req.file.filename, req.file.path, req.file.size, req.file.mimetype, case_id || null
  );

  // Simulate OCR and auto-classification
  const autoCategory = req.file.mimetype.includes('pdf') ? '法律文件' : req.file.mimetype.includes('image') ? '證據照片' : '其他附件';
  db.prepare('UPDATE files SET auto_category = ?, ocr_text = ? WHERE id = ?').run(autoCategory, `[OCR 辨識文字 - ${req.file.originalname}]`, result.lastInsertRowid);

  res.json({ id: result.lastInsertRowid, originalName: req.file.originalname, autoCategory });
});

app.get('/api/files', authMiddleware, (req, res) => {
  const files = db.prepare('SELECT f.*, c.case_number FROM files f LEFT JOIN cases c ON f.case_id = c.id ORDER BY f.created_at DESC').all();
  res.json({ files });
});

// ==================== SERVE FRONTEND (PRODUCTION) ====================


const distPath = path.join(__dirname, '..', 'dist');
if (existsSync(distPath)) {
  app.use(express.static(distPath));
  // SPA fallback: all non-API routes serve index.html (Express 5 syntax)
  app.use((req, res, next) => {
    if (!req.path.startsWith('/api') && req.method === 'GET') {
      res.sendFile(path.join(distPath, 'index.html'));
    } else {
      next();
    }
  });
}

// ==================== GET LAN IP ====================
function getLanIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) return iface.address;
    }
  }
  return 'localhost';
}

// Start server
app.listen(PORT, '0.0.0.0', () => {
  const lanIP = getLanIP();
  console.log(`\n  ✅ ClientFlow AI Legal ERP Server`);
  console.log(`  📍 本機: http://localhost:${PORT}`);
  console.log(`  🌐 區網: http://${lanIP}:${PORT}`);
  console.log(`  📦 Database: SQLite (WAL mode)`);
  console.log(`  🔑 Default login: admin / admin123\n`);
});
