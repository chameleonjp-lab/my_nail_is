# Nail Studio 第26版　自由制作の26項目を再検査

第24版で導入した機能と、実際に使うと不足していた点を分けて記録する。第24版は [#24](https://github.com/chameleonjp-lab/nail_art/pull/24) の最終変更 `40674b3`、統合時の基準は [#25](https://github.com/chameleonjp-lab/nail_art/pull/25) 反映後の `4e8797f`。比較に使う第23版は `00c447b`。検査にはテスト用の作品と空のブラウザを使った。

## 26項目の照合表

「追加修正」は第24版の操作だけでは満たせない条件があった項目。「再検査」は実装済みの操作を今回も確認した項目。試験名は `tests/` 以下のファイルに対応する。実機でしか測れない条件は末尾に分けた。

| 番号 | 第24版で導入した操作 | 判定と今回の確認内容 | 主な試験 |
|---|---|---|---|
| 01 | 保存状態と作品の救出 | 再検査。保存先を開けない間は警告とダウンロードが残る。幅320で表示と復帰を確認 | recovery-screen |
| 02 | 書き込み失敗からの復帰 | 再検査。確定前に失敗させ、既存の記録、作業中の変更、履歴が残ることを照合 | studio-save-screen、library |
| 03 | 同時編集を別案に退避 | 追加修正。2タブの変更を分離。第23版を開いたままの更新時は旧タブを閉じてから再読込を案内し、移行後の旧版書き込みを拒否 | studio-save-screen、upgrade-screen |
| 04 | 指、表裏、道具、表示の再開 | 追加修正。手だけを替えて閉じた場合も復元。作例54条件と新規50条件で指を選び直さずに編集し、対象外の記録を照合 | reopen-screen、studio-save-screen |
| 05 | 同じ形や長さで調整値を消さない | 追加修正。形・長さ1,280条件。絵のない指の消去と同じ仕上げの一括指定も履歴を増やさない | edit-intent、phone |
| 06 | 拡大中の誤った取り消し防止 | 追加修正。画面が操作対象から外れたときは途中の指の記録を破棄。動きと中断の112条件、短い2本・3本指タップを確認 | edit-intent、phone |
| 07 | 模様ごとの色指定 | 再検査。7種の模様を5画面で変更し、取り消しとやり直しを確認。透明な先端での色指定も区別 | palette-screen |
| 08 | 手用とチップの往復 | 追加修正。切替先の初回は白紙。明示して写す場合だけ幅・柄の見切れ・飾りを案内。キャンセルと往復後の寸法を確認 | selection-screen、nine-designs-screen |
| 09 | 見本を試すだけで作品を増やさない | 再検査。15件を見ても一覧は空。変更または明示的に残す操作で保存 | examples-screen、nine-designs-screen |
| 10 | 参考写真を固定・拡大・連続採色 | 追加修正。写真1枚から5色。4,200画素幅の細い縞で元画像の1画素を照合。形式と容量のエラーを区別 | palette-screen、palette-sheet |
| 11 | 色見本、名前、対象を指定した置換 | 追加修正。見えない線や消しゴムを除外。赤い先端8本を青に変え、水玉・リボン・質感・似た別色を保つ | palette-sheet、nine-designs-screen |
| 12 | 複数の指の選択と混在表示 | 追加修正。左右の薬指を除く8本で色変更。1本用の筆に切り替え、対象内の別の指を選んで戻っても8本を保持 | selection-screen |
| 13 | 選んだ部分だけのコピー | 追加修正。810組で全体コピーを従来処理と比較。部分指定8種の計6,480件で他の項目を照合。色だけなら格子を再計算しない | copy-matrix、selection-screen |
| 14 | 反転、反対の手、飾りの実寸と自動調整 | 追加修正。移し先に残る長さを使う。表と裏で縁にかかる候補の指、番号と寸法を確定前に表示。反転と粒の位置を照合 | copy-matrix、mirror、relocation |
| 15 | 技法の仮表示と確定 | 追加修正。44技法を試し、取り消しで記録と履歴が増えないことを確認。選択しただけでは型紙を解除しない | preview-screen、selection-screen |
| 16 | 自由制作と任意の練習 | 再検査。技法を選び自由制作に戻る経路、作例からの編集、施術記録を確認 | preview-screen、nine-designs-screen、service |
| 17 | 選択範囲と爪全体の塗り分け | 再検査。描画範囲と型紙、保護範囲を分け、塗る絵がない操作と境界を確認 | creative-layers、boundaries、preview-screen |
| 18 | シールの重なりと復元 | 追加修正。別々に写した絵とシールに元の遮りを残さない。リボンの上の線だけを取り除き再保存 | creative-layers、nine-designs-screen |
| 19 | 線ごとの表示・固定・再編集 | 追加修正。非表示の線を一括置換から保護。交差する2本に31本を描き足して再開し、下の線だけを変更 | layers-screen、creative-layers |
| 20 | 飾りのまとまりと個別編集 | 再検査。台座と石の固定関係、移動・反転・複製を検査。リースの石1粒だけ色を変えて他の石を照合 | multi-mount、relocation、nine-designs-screen |
| 21 | 素材と光の独立調整 | 追加修正。古い遮光の復活を防ぎ、硬化後の帯の位置も左右40％まで調整可能。青緑の作品で位置を16％ずらし、透明な先端を保って再保存 | optics、mirror、nine-designs-screen |
| 22 | 照準・拡大窓・道具の持ち替え | 追加修正。小画面の操作欄を再配置。持ち手2種×上下2方向×根元・両端・先端で道具と照準の座標、筆跡、持ち替え後の太さを検査 | phone、palette-sheet |
| 23 | 別案、比較、検索、削除の取り消し | 追加修正。別案と元の作品の独立、復元、識別名、取り込んだ作品での色名の検索を確認 | studio-save-screen、library、checkpoint |
| 24 | 編集可能な作品の単体・一括移行 | 追加修正。筆の設定も復元。別のブラウザに取り込み、1本を修正して再開。旧形式の控え、破損・未対応形式、90本と画像58層を照合 | archive-sets、studio-save-screen、library |
| 25 | 希望を伝えるデザイン表 | 追加修正。指別の情報と長文の収まりを確認。紺の5枚は幅と全長を出力時に検査。全長は13・9・8・7・6 mm | palette-sheet、nine-designs-screen |
| 26 | 条件付き撮影名、手と爪だけの出力 | 再検査。透過・連写の識別と画像の復号を確認。手、10本、デザイン表の出力と再読込を検査 | photo-screen、palette-screen、repeat-screen、phone |

## 検査結果の読み方

- [第24版と第25版の初回検査](https://github.com/chameleonjp-lab/nail_art/actions/runs/52272400525) では当時の公開版で再開後の薬指が一致せず、小画面にも不具合があった。配信設定は第23版を指していた。
- [9作品各2周・再開104条件・画像36枚の比較](https://github.com/chameleonjp-lab/nail_art/actions/runs/52273948841) では、試験用ブラウザで拡大、回転、反射の変更、取り消し、撮影、保存、再読込を実施。比較対象は凹凸18枚と屈折18枚。第23版と画像ファイル単位で照合した。
- [小画面の操作と16点の照準](https://github.com/chameleonjp-lab/nail_art/actions/runs/52274677193)、[旧版との混在と復旧](https://github.com/chameleonjp-lab/nail_art/actions/runs/52275053945)、[光の位置を追加した後の検査](https://github.com/chameleonjp-lab/nail_art/actions/runs/52275380677) も参照。両手の仕上げで本数表示の試験が停止したため、対象の本数と実際に変えた本数を分けて[再検査](https://github.com/chameleonjp-lab/nail_art/actions/runs/52275738161)した。

## 再検査と制約

[基本の起動手順](studio-24.md) に加えて次を実行する。旧版の検査には第23版の `dist` を用意し、`STUDIO_OLD_DIST` にそのパスを指定する。追加の検査設定は配信物に含めない。

```sh
node tests/upgrade-screen.mjs
node tests/nine-designs-screen.mjs
npx --no-install playwright install chromium
PHONE_WORKERS=1 node tests/phone.mjs precision,gestures,draw,art,layout,touch,under,photo,finish
```

WebKitのモバイル表示は320×568、390×844、402×874、430×932、844×390で色とレイアウトを確認。9作品の個別編集は402×874、表示倍率3で実施。各作品で編集前、保存後、再開して再保存した後の左右10本を比較する。精密な数値と色の一部は表示中の入力欄に入力イベントを送った。複数指と筆先の座標はChromiumのタッチ入力で補った。

iPhone 17 Pro実機のSafariのメモリ推移、端末側のタブ破棄、アプリの切替、キーボード、実際の持ち替え、操作時間の中央値や迷いは未計測。記録や画像の一致だけで実機の挙動や見栄えのすべては判定できない。旧版で結合済みの絵は土台のまま維持する。
