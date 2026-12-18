const IMAGE_URL_ERROR = '請輸入以 https:// 開頭的有效圖片網址';

export const imageUrlError = (url: string): string => {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (!/^https:\/\/[^/?#\\\s]/i.test(trimmed)) return IMAGE_URL_ERROR;
  try {
    return new URL(trimmed).hostname ? '' : IMAGE_URL_ERROR;
  } catch {
    return IMAGE_URL_ERROR;
  }
};

/** 以 Image 載入確認 URL 可取得圖片資源（瀏覽器端，受 CORS／防盜連影響）。 */
const probeAvatarImageUrl = (url: string, timeoutMs = 10_000): Promise<void> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    let settled = false;

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      fn();
    };

    const timer = window.setTimeout(() => finish(() => reject(new Error('timeout'))), timeoutMs);
    img.onload = () => finish(resolve);
    img.onerror = () => finish(() => reject(new Error('load failed')));
    img.src = url;
  });

export const validateAvatarUrlReachable = async (url: string): Promise<string | null> => {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const error = imageUrlError(trimmed);
  if (error) return error;
  try {
    await probeAvatarImageUrl(trimmed);
    return null;
  } catch {
    return '無法載入大頭照 URL，請確認連結可造訪且為有效圖片';
  }
};
