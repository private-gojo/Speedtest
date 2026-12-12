const e=`'Developers': 開発者
'Test Again': 'もう一度テストする'
'Unknown': '不明'
'Result Not Found': >-
  結果が見つかりません
'Max Resolution': >-
  最大解像度
'Load Time': >-
  読み込み時間
'Buffering': >-
  バッファリング
'Scroll for more': >-
  スクロール
result:
  additional-download-servers: ダウンロードテストに使用される追加のサーバー

# compare your speed card
compare_your_speed:
  'Compare Your Speed': 'あなたの速度を比較'
  'How this data is sourced': 'このデータの収集方法'
  'tooltip_body': 'このリストに掲載されるには、オペレーターまたはISPが市場の総テストサンプルの3％以上を占めている必要があります。指定された地域または都市で少なくとも2つのオペレーターまたはISPがこのしきい値を満たしている場合にデータを表示します。'
  'Learn More': '詳細'
  'Providers in {{place}}': '{{place}}のプロバイダー'
  'Your Speed': 'あなたの速度'
  'Download': 'ダウンロード'
  'Median Speed': '速度の中央値'
  'Your Latency': 'あなたのレイテンシ'
  'Median Latency': 'レイテンシの中央値'
  'Price range': '価格帯'
  'Internet type': 'インターネットの種類'
  'Geographic reach': '地理的範囲'
  'Call': '通話'
  'View Plans': 'プランを見る'
  'Upload': 'アップロード'
  'Ping': 'Ping'
  'ms': 'ms'
  'Calculating': '計算中...'
  'Locating': '位置を特定中…'
  'Something went wrong': '問題が発生しました'
  'Please try again later': '後でもう一度お試しください。'
  'Show {{provider}} details': '{{provider}}の詳細を表示'

# downdetector
ddeot:
  'Top Outages': 主要な障害
  'Browse Services': サービスを見る
  'View {{name}} on Downdetector': 'Downdetector で {{name}} を表示'
  'Open {{name}} in the Speedtest app': 'Speedtest アプリで {{name}} を開く'
  'Provider Status': プロバイダーのステータス
  'Submit a Report': 報告を送信
  'No Problems': 問題なし
  'Loading provider status': プロバイダーのステータスを読み込み中
  'Downdetector User Outage Reports': Downdetector ユーザーによる障害報告

'Speedtest Articles': Speedtest 記事

# audience survey
audience:
  rate_provider: プロバイダーを評価
  thanks: ご意見をありがとうございます
  privacy: ご感想をお寄せいただくことで、<a href="https://www.ookla.com/privacy" target="_blank" title="Opens in new tab" rel="noopener noreferrer">個人情報保護方針</a>に定めのある通り、お客様はOoklaがこの情報を共有することを認識し、同意したものとみなされます。

mobile:
  pretest-ad:
    header: Speedtestがお気に入りですか？アプリをゲットしましょう
    body: Speedtestをダウンロードして高度なメトリクス、サーバー選択、テスト履歴などの機能を使いましょう
  pretest-ad-new:
    header: アプリを使えばスピードテストはより簡単になる
    body: スピードテストのアプリをダウンロードしてメトリックスやビデオテスト、通信エリアマップなどを追加しましょう。
    try-app: アプリをお試しください
    or: または
    skip: 続きはウェブで
  test-ad:
    body: より多くのメトリクス、ビデオテスト、通信エリアマップをご利用いただけます、
    extended-text: さらに多くの機能を<b>Speedtestアプリで</b>
  eot-ad:
    shortened-text: その他多数…

Mobile-Apps: モバイルアプリ

lower-content:
  desktop-apps: デスクトップアプリ

test_mode_toggle:
  switch_connection_type: '接続タイプを切り替える'
  tooltip_single: 'シングル接続モードは、VPN経由のテストや単一ファイルのダウンロードのシミュレーションに最適です。'
  tooltip_multi: 'マルチ接続モードは、複数のストリームを並列に使用して最大の潜在速度を表示します。'

loaded-latency-results-history:
  ping-tooltip:

# user-resend.php
'You should receive an email shortly with a reset link if an account exists with that email.': >-
  その電子メールのアカウントが存在する場合、リセットリンクが記載された電子メールが間もなく届くはずです。

# Results
Results History: 結果履歴
All Results: すべての結果
Web Results Only: ウェブ結果のみ
Date/Time: 日付/時間
Download: ダウンロード
Upload: アップロード
Server/Location: サーバー/場所
Provider: プロバイダー
Actions: アクション
You have no results: 結果がありません。

# Results Footer
Rows per page: 1ページあたりの行数
'page #': ページ番号
of: の

# Result History Load Failure
sorry_we_werent_able_to_load_your_results: 申し訳ありませんが、結果を表示できませんでした。もう一度お試しになるには、
reload the page: こちらをクリックしてページを再読み込みしてください

# Results Dialogs
Add note: メモを追加
Save: 保存
Cancel: キャンセル
Delete: 削除
Delete result: 結果を削除

results-history:
  sign-in-on-mobile: <a href="/apps" data-testid="mobile-app-link" target="_blank" title="Opens in new tab" rel="noopener noreferrer">モバイルアプリ</a>でアカウントにサインインして、結果をここで表示してください。
  take-test-or-sign-in-on-mobile: <a href="/run">テストを受ける</a>または他のデバイスでサインインして、ここで結果を確認してください。
  sign-in-or-register:
    with-no-results: <a href="/login">サインイン</a>または<a href="/register">アカウントを作成</a>して、ウェブやモバイルデバイスで結果を確認してください。
    with-results: <a href="/login">サインイン</a>または<a href="/register" data-testid="register-link">アカウントを作成</a>して、すべてのデバイスで結果をここに表示してください。
  note-test-date-time: '{{date}}の{{time}}に実施された速度テストについて'
  delete-confirmation: この結果は履歴から完全に削除されます。本当に削除しますか。

# Result Details
Speed: スピード
Test ID: テスト ID
Responsiveness: 応答性
Idle: アイドル
Low: 低
High: 高
Packet Loss: パケット損失
Data Used: 使用データ
Connections: 接続
Connection: 接続
Multi: マルチ
Single: シングル
Device: デバイス
User Location: ユーザーの位置
IP Address: IPアドレス
Internal IP: 内部IP
External IP: 外部IP

# Login page
'Continue with Email': >-
  メールアドレスで続行
'Sign In with Email': >-
  Eメールでサインイン
'OR': >-
  または
'Sign In': >-
  サインイン
'Sign in to your account': >-
  無料のSpeedtest<sup>®</sup>アカウントにサインインして、すべての結果を一箇所で確認

# Register
'By signing up, you agree to our Terms of Service and Privacy Policy.': >-
  アカウントを作成することにより、あなたは18歳以上であることを認め、当社の<a href="/about/terms">利用規約</a>および<a href="https://www.ookla.com/privacy" target="_blank" rel="noopener noreferrer">プライバシーポリシー</a>に同意したものとみなされます。
'Get instant access to your Speedtest history and preferences': >-
  Speedtestの履歴と設定に即座にアクセス
'Create Account': >-
  アカウントを作成

# Request reset password
forgot-password:
  password-reset: サインインに使用する電子メールアドレスをご入力いただくと、パスワードリセットリンクを記載した電子メールをお送りします

# Reset password page copy
'Enter your new password': >-
  新しいパスワードを入力してください

# Resend confirmation email
'Resend Confirmation Email': >-
  確認メールを再送信
'Enter your email address to resend the confirmation email': >-
  確認メールを再送信するには、メールアドレスを入力してください

# errors and alerts
'The email and password you entered did not match our records. Please try again or sign up.': >-
  入力されたメールアドレスとパスワードが当社のデータと一致しません。もう一度お試しいただくか、登録を行ってください。
'This email address has already been registered via Google or Apple. Please login with Google or Apple, or set a password by clicking the link below to reset it.':
  |
  こちらのメールアドレスはGoogleまたはAppleを介して既に登録されています。
  GoogleまたはAppleでログインするか、以下のリンクをクリックしてパスワードのリセットと再設定を行ってください。

# error msg for login/register via SSO
'Google Unavailable': >-
  Google を利用できません
'Apple Unavailable': >-
  Apple を利用できません
'Unable to authenticate with Google.': >-
  Googleで認証できません。
'Unable to authenticate with Apple.': >-
  Appleで認証できません。
'Please try continuing with email.': >-
  メールでの続行をお試しください。

# Contextual Indicators
contextual-indicators:
  web-browsing: <b>ウェブ・ブラウジング</b> はメールの確認やソーシャルメディアの閲覧といった基本的ブラウジングタスクをどの程度処理できるかを決定します。
  video-streaming: <b>ビデオ・ストリーミング</b> には良好な ダウンロード 速度が必要です。高解像度コンテンツの場合には特に求められます。レイテンシーが高いと定期的にバッファリングを起こすことになります。
  online-gaming: <b>オンラインゲーム</b> はラグを防ぐための適度な速度と高速 Ping 次第で決まります。
  video-calling: <b>ビデオ通話</b> には良好な速度の ダウンロード や アップロード が求められます。レイテンシーが高いと映像の同期を妨げることになります。
  learn-more: 詳細はこちら

# Speedtest Auto-Start
speedtest-auto-start:
  switching-on: これをオンにすると、今後 <a href="/" target="_blank" title="Opens in new tab" rel="noopener noreferrer">Speedtest.net</a> にアクセスしたときにテストが自動的に開始されます。
  switching-off: これをオフにすると、今後 <a href="/" target="_blank" title="Opens in new tab" rel="noopener noreferrer">Speedtest.net</a> にアクセスしたときにテストが自動的に開始されなくなります。
  switched-off: 今後 <a href="/" target="_blank" title="Opens in new tab" rel="noopener noreferrer">Speedtest.net</a> にアクセスする際、テストを手動で開始する必要があります。
  switched-on: 今後 <a href="/" target="_blank" title="Opens in new tab" rel="noopener noreferrer">Speedtest.net</a> にアクセスする際、テストは自動的に開始されます。

'Finding provider': >-
  プロバイダを発見中

'more': その他

privacy_updated_notice: >-
  更新された
  <a href="https://www.ookla.com/privacy" target="_blank" rel="noopener noreferrer">プライバシーポリシー</a>および
  <a href="https://www.accenture.com/en/support/company-cookies-similar-technology" target="_blank" rel="noopener noreferrer">Cookieポリシー</a>をお読みいただくことをお勧めします。
'Feedback': >-
  フィードバック
`;export{e as default};
