<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/favicon-dark.svg" />
    <img src="public/favicon.svg" alt="" width="40" height="40" align="center" />
  </picture>
  TVA — Timeline Viewing Assistant
</h1>

_For all titles. Always._ · [English](README.md)

![TVA のホーム：次に観る作品、視聴の進み具合、作品のつながりマップと舞台の地球儀](docs/images/home-ja.jpg)

マーベル、どれから観る？ MCU、Netflix のディフェンダーズ・サーガ、FOX の X-MEN、旧スパイダーマン、SSU、スパイダーバース、そして『デッドプール＆ウルヴァリン』が呼び戻した過去作まで、作品のつながりを一枚の地図にした、ファンによる非公式の視聴順マップです。作品を選ぶと、その前に観ておきたい作品が順番にわかります。MCU 以外の作品は、MCU とつながるものだけを載せています。

**サイト：https://tva.solclarus.me/ja**

| 作品を選ぶと、先に観る作品がわかる                                                      | どのアースに誰がいるか                                                               | スマホでも                                                                |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| ![エンドゲームのカードと、先に観る21作品を示したつながりマップ](docs/images/map-ja.jpg) | ![アースごとにキャラクターを円で並べた図。中央が MCU](docs/images/characters-ja.jpg) | ![スマホのリスト表示で作品カードを開いたところ](docs/images/phone-ja.jpg) |

- **ホーム**：次に観る作品、どこまで観たか、これから公開される作品を、つながりマップを囲んで表示。
- **作品**：全作品を、つながりのマップかリストで。おすすめ順・公開順・作中の時系列で並べ替え。
- **作品カード**：作品の基本情報、先に観る作品、出演キャラクター、日本での配信先。X でのシェアも。
- **キャラクター**：どのアースに誰がいて、誰が別のアースへ渡ったか。
- **舞台**：物語の舞台を地球儀と宇宙の地図で。
- **視聴記録**：観た作品を端末に記録し、進み具合を画像でシェア。

日本語と英語に対応。表示の状態はすべて URL に残るので、どの画面もリンクで共有できます。

作品・順番・キャラクター・舞台に誤りや抜けがあれば、[Issue](https://github.com/solclarus/tva/issues/new/choose) で教えてください。データの修正がいちばん助かります。自分で直す場合は [CONTRIBUTING.md](CONTRIBUTING.md#日本語) にデータの場所をまとめています。

画面ごとの詳しい説明は [docs/guide.md](docs/guide.md)、データの管理方法（地図に載せる基準や、新作が出たときの手順）は [docs/data.md](docs/data.md) にあります（どちらも英語）。開発の手順は [README.md](README.md#development) を見てください。

## ライセンスとクレジット

ソースコードは [MIT](LICENSE) です。作品名・キャラクター・ロゴ・ポスターは各権利者に帰属し、このライセンスの対象外です。本サイトはファンによる非公式プロジェクトで、Marvel、Disney、Sony Pictures、Netflix、20th Century Studios とは関係がありません。

公開日とポスターは [TMDB](https://www.themoviedb.org/) から取得しています。This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.
