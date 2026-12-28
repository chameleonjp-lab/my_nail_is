# Nail Studio for iPhone

このフォルダはiPhoneアプリのプロジェクトです。Safari版は従来どおりリポジトリ直下の `dist` を使用します。アプリの配信日とWeb版の更新日は別々に決められます。

## iPhoneで確認する方へ

Appleの会員登録前でも、GitHubの [iPhone checks](https://github.com/chameleonjp-lab/nail_art/actions/workflows/nail-ios.yml) で検査結果を確認できます。署名のない検査用ファイルはiPhoneに直接インストールできません。

初回の実機テストには、Apple Developer Programへの登録後に、Appleが配布するテスト用アプリ [TestFlight](https://apps.apple.com/jp/app/testflight/id899247664) を使う予定です。公開前には登録者本人が契約、本人確認、販売元の名義、サポート窓口、配信地域と価格を確認します。Appleの認証コードや署名用の鍵をチャットやリポジトリに書く必要はありません。

## アプリに含むもの

- 左右の手、描画、9つのお手本、2本の動画、図鑑をアプリ内から読みます。制作中に外部サイトからプログラムを取得しません。図鑑から開く外部の出典や、iCloud上にしかない写真には通信が必要です。
- iOSの写真選択画面で1枚を選びます。最大5色の候補を表示し、写真の任意の位置からも色を選べます。気に入った色は「マイカラー」に残せます。元画像を色見本のファイルに保存しません。
- 作品はアプリ専用のWebKit保存領域、マイカラーはアプリ内のファイルに残ります。Safariやほかの端末の作品とは同期しません。アプリを削除する前に画像として残してください。画像だけから編集状態に戻すことはできません。
- 撮影したPNGをそのまま写真アプリに追加します。追加を許可しない場合も共有画面からファイルに保存できます。

## 開発と検証

Xcode 26以降、iOS 17以降を対象とします。Xcodeで `NailStudio.xcodeproj` を開き、共有スキームの `NailStudio` を選択します。スキームのビルド前処理は `prepare.sh` です。新規取得時に素材が未生成なら、最初に `bash ios/prepare.sh` を実行します。生成物はGitに含めません。

```sh
node ios/check-web.mjs
node ios/check-adapter.mjs
bash ios/test-simulator.sh
```

検査は一時的なシミュレーターで行います。実機に署名する操作も、Appleに送る操作もありません。アプリに含める編集部分は同じコミットの `dist/studio.js` を再コンパイルせずに使います。モデルの読み込み、画像の保存、作品一覧、色の選択などの要素をWeb版で変更したときは、アプリの検査をやり直します。

## 提出前の確認

1. [登録方法](https://developer.apple.com/jp/help/account/membership/enrolling-in-the-app)で名義と年会費を確認します。個人登録では販売元に本名が表示されます。屋号だけを表示できるとは限りません。
2. [App Store Connect](https://appstoreconnect.apple.com/)で識別子とアプリ名が利用できるか確認し、アプリを登録します。候補の識別子は `com.chameleonjp.nailstudio` です。Appleの登録先と一致させてから署名します。
3. アプリの権利、年齢制限、プライバシー申告、サポートと問い合わせ先、暗号化に関する回答を確認します。ストアに掲載するURLは、ログイン不要で読める公開ページを用意します。
4. 配信用に署名したビルドをTestFlightで試します。iPhone 17 Proで初回起動、機内モード、左右の読み込み、写真のキャンセルと許可拒否、色の保存と削除、9つのお手本、動画2本の頭出し、10本表示、透過画像の共有、バックグラウンドからの復帰、再起動、アプリの上書き更新を確認します。Safari側のデータに影響がないことも確認します。
5. [ストア掲載案](store/listing-ja.md)、[サポート原稿](store/support-ja.md)、[プライバシー原稿](store/privacy-ja.md)と実際に提出する内容を照合し、画面写真を添えて審査に提出します。公開タイミングは審査後に選べます。
