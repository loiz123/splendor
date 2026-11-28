/**
 * 用户名管理工具
 */

const USERNAME_KEY = 'splendor_username';

// Random Vietnamese nouns + adjectives
const nouns = [
  'Thương nhân',
  'Nhà thám hiểm',
  'Nhà sưu tầm',
  'Hiệp sĩ',
  'Lãnh chúa',
  'Bá tước',
  'Hầu tước',
  'Nghệ nhân',
  'Bậc thầy',
  'Học giả',
  'Hoàng tử',
  'Công chúa',
  'Thủy thủ',
  'Du khách',
];

const adjectives = [
  'Vui vẻ',
  'Dũng cảm',
  'Thông minh',
  'Bí ẩn',
  'May mắn',
  'Rực rỡ',
  'Thanh lịch',
  'Nhanh nhẹn',
  'Khôn ngoan',
  'Điềm tĩnh',
  'Nhiệt huyết',
  'Thân thiện',
  'Sắc sảo',
  'Quyết đoán',
];

/**
 * Generate a random Vietnamese username
 */
export function generateRandomUsername(): string {
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const number = Math.floor(Math.random() * 100);
  return `${noun} ${adjective} ${number}`;
}

/**
 * 保存用户名到 localStorage
 */
export function saveUsername(username: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(USERNAME_KEY, username);
  }
}

/**
 * 从 localStorage 读取用户名
 */
export function loadUsername(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem(USERNAME_KEY);
  }
  return null;
}

/**
 * 获取或生成用户名（如果不存在则生成新的）
 */
export function getOrGenerateUsername(): string {
  let username = loadUsername();
  if (!username) {
    username = generateRandomUsername();
    saveUsername(username);
  }
  return username;
}

/**
 * 清除保存的用户名
 */
export function clearUsername(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(USERNAME_KEY);
  }
}
