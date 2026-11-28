/**
 * 获取 Socket 服务器地址
 * 优先使用环境变量 NEXT_PUBLIC_SOCKET_URL，未设置时回退到同域名 :3001（本地开发）
 */
export function getSocketUrl(): string {
  if (process.env.NEXT_PUBLIC_SOCKET_URL) {
    return process.env.NEXT_PUBLIC_SOCKET_URL;
  }
  if (typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:3001`;
  }
  return 'http://localhost:3001';
}
