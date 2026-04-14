import './globals.css';

export const metadata = {
  title: '八字 × 衣著增運系統',
  description: '輸入你的出生年月日時，系統可根據你的增運要求建議最適合的衣著配色。',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}