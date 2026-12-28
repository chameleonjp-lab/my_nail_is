import SwiftUI

struct ColorSheet: View {
    @State var book: ColorBook
    let picking: Bool
    let close: (String?) -> Void
    @State private var error = false
    @State private var removing: StudioColor?
    private let rose = Color(red: 0.52, green: 0.15, blue: 0.31)
    var body: some View {
        NavigationStack {
            List {
                Section {
                    if book.colors.isEmpty {
                        Label("まだ色を残していません", systemImage: "paintpalette")
                            .font(.headline).padding(.vertical, 12)
                    }
                    ForEach(book.colors) { chip in
                        HStack(spacing: 14) {
                            RoundedRectangle(cornerRadius: 13, style: .continuous)
                                .fill(Color(red: Double(chip.red)/255, green: Double(chip.green)/255, blue: Double(chip.blue)/255))
                                .frame(width: 64, height: 48)
                                .overlay(RoundedRectangle(cornerRadius: 13).stroke(.primary.opacity(0.13)))
                            Text(chip.hex).font(.body.monospacedDigit())
                            Spacer()
                            if picking {
                                Button("使う") { close(chip.hex) }.buttonStyle(.bordered)
                                    .accessibilityLabel(chip.hex + " を使う")
                            }
                            Button(role: .destructive) { removing = chip } label: {
                                Image(systemName: "trash").frame(width: 40, height: 44)
                            }.buttonStyle(.borderless).accessibilityLabel(chip.hex + " を削除")
                        }
                        .padding(.vertical, 3)
                    }
                } header: {
                    Text(picking ? "使いたい色を選んでください" : "このiPhoneに残した色")
                } footer: {
                    Text("調色パレットで「今の色を残す」を押すと、別の作品にも同じ色を使えます。元の写真はここには残りません。")
                }
            }
            .navigationTitle("マイカラー")
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("閉じる") { close(nil) } } }
            .confirmationDialog("この色を削除しますか？", isPresented: Binding(
                get: { removing != nil }, set: { if !$0 { removing = nil } }
            ), titleVisibility: .visible, presenting: removing) { c in
                Button(c.hex + " を削除", role: .destructive) {
                    do { try book.put(c, keep: false) } catch { self.error = true }
                }
                Button("キャンセル", role: .cancel) {}
            } message: { _ in Text("完成した作品の色は変わりません。") }
            .alert("変更を保存できませんでした", isPresented: $error) { Button("閉じる") {} }
        }.tint(rose)
    }
}

struct StudioInfo: View {
    let license: String
    let close: () -> Void
    var body: some View {
        NavigationStack {
            List {
                Section("Nail Studio") {
                    Text("「作る」で自由にデザイン。「学ぶ」では、好きなお手本を途中から開いて、自分の作品に仕上げられます。")
                    Text("「色を作る」で写真を選ぶと、写真の中から最大5色を提案します。写真を直接タップしても色を拾えます。")
                }
                Section("プライバシーポリシー") {
                    Text("開発者はアプリ内の作品や入力内容を収集しません。広告や行動追跡の仕組みはありません。")
                    Text("写真は選んだ1枚を端末内で処理し、調色を閉じるとアプリは読み込んだ画像を破棄します。iCloud上の写真を選んだ場合は、iOSが画像を取得することがあります。")
                    Text("作品とマイカラーはこのアプリ内に保存します。Safariの作品とは別です。作品の「⋯」やマイカラーのごみ箱から削除できます。アプリを削除すると、アプリ内の作品と色も消えます。端末のバックアップにはiOSの設定が適用されます。")
                    Text("「写真に保存」で許可を得たときだけ画像を写真アプリに追加します。共有先に渡すのは選んだ作品画像です。写真アプリと共有先に残る画像は、それぞれの保存先で管理してください。")
                    Text("図鑑の外部リンクはブラウザで開きます。外部サイトでは、各サイトのプライバシーポリシーが適用されます。")
                }
                Section("保存できないとき") {
                    Text("端末の空き容量をご確認ください。写真の追加を許可していない場合は、撮影画面の「共有」からファイルにも保存できます。写真に書き出すと、後から編集するための情報は含まれません。")
                }
                Section("お問い合わせ") {
                    Text("不具合を報告する前に、個人情報や作品の写真が入っていないかご確認ください。GitHubへの投稿は一般に公開されます。")
                    Link("開発者に不具合を報告する", destination: URL(string: "https://github.com/chameleonjp-lab/nail_art/issues/new")!)
                }
                Section("ライセンス") {
                    NavigationLink("Three.js") {
                        ScrollView { Text(license).font(.footnote).textSelection(.enabled).padding() }
                            .navigationTitle("Three.js")
                    }
                }
            }
            .navigationTitle("このアプリについて").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("閉じる", action: close) } }
        }
    }
}
