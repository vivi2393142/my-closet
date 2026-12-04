import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { api } from '../lib/api';

interface AuthGateProps {
  googleEnabled: boolean;
  pinEnabled: boolean;
  onSuccess: () => void;
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  missing_code: 'Google 登入未回傳授權碼，請再試一次。',
  token_exchange_failed: 'Google 授權驗證失敗（請確認 Client Secret 與 Redirect URI）。',
  no_access_token: '無法取得 Google 存取權杖。',
  not_allowed: '此 Google 帳號不在 ALLOWED_EMAILS 白名單中。',
  oauth_error: 'Google 登入過程發生錯誤。',
};

export function AuthGate({ googleEnabled, pinEnabled, onSuccess }: AuthGateProps) {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    const code = new URLSearchParams(window.location.search).get('auth_error');
    return code ? AUTH_ERROR_MESSAGES[code] || `登入失敗（${code}）` : null;
  });

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await api.loginWithPin(pin.trim());
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : '驗證失敗');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#f5f4f2] flex flex-col items-center justify-center px-6 pt-safe pb-safe">
      <div className="w-full max-w-sm embedded-card rounded-xl p-8">
        <p className="font-mono-label text-[11px] text-[#8a2233] mb-2">
          PRIVATE ARCHIVE · ACCESS
        </p>
        <h1 className="font-editorial text-3xl text-[#17161a] mb-2">
          My Closet
        </h1>
        <p className="text-sm text-[#6b6a72] leading-relaxed mb-7">
          個人極簡智慧衣櫃。請驗證身份以開啟您的專屬 Lookbook。
        </p>

        {googleEnabled && (
          <button
            type="button"
            onClick={() => {
              window.location.assign('/api/auth/google');
            }}
            className="w-full flex items-center justify-center gap-2.5 h-11 rounded-lg bg-[#17161a] text-white text-sm font-medium active:scale-[0.98] transition-transform mb-4"
          >
            使用 Google 帳號登入
          </button>
        )}

        {error && !pinEnabled && (
          <p className="text-xs text-[#8a2233] font-medium mb-3">{error}</p>
        )}

        {pinEnabled && (
          <form onSubmit={handlePinSubmit} className="space-y-3">
            <div className="relative">
              <Lock className="w-4 h-4 text-[#6b6a72] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="輸入個人存取密碼"
                autoComplete="current-password"
                className="w-full h-11 pl-10 pr-4 rounded-lg bg-[#f9f8f6] border border-[#e3e1dd] text-sm text-[#17161a] placeholder:text-[#6b6a72]/70 focus:outline-none focus:border-[#8a2233]"
              />
            </div>

            {error && (
              <p className="text-xs text-[#8a2233] font-medium">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading || !pin.trim()}
              className="w-full h-11 rounded-lg bg-[#8a2233] text-white text-sm font-medium disabled:opacity-45 active:scale-[0.98] transition-all"
            >
              {loading ? '驗證中...' : '進入衣櫃'}
            </button>
          </form>
        )}

        {!googleEnabled && !pinEnabled && (
          <div className="p-3.5 rounded-lg bg-[#f9f8f6] border border-[#e3e1dd] text-xs text-[#6b6a72] leading-relaxed">
            尚未設定伺服器存取鎖（`APP_ACCESS_KEY` 或 `GOOGLE_CLIENT_ID`）。請於 Vercel 環境變數或 `.env` 完成設定。
          </div>
        )}
      </div>
    </div>
  );
}
