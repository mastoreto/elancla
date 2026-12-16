# Changelog

All notable changes to this project will be documented in this file. See [commit-and-tag-version](https://github.com/absolute-version/commit-and-tag-version) for commit guidelines.

## [0.2.26](https://github.com/mastoreto/elancla/compare/v0.2.25...v0.2.26) (2026-12-16)

### Features

* **api:** add church codes, church ranking and in-app administration to the challenge ([3bcecfe](https://github.com/mastoreto/elancla/commit/3bcecfed62a9182d70bf5d6a540ee6d8fbb3489d))
* **api:** count late days by the grace save and halve them afterwards ([639aa64](https://github.com/mastoreto/elancla/commit/639aa642a5f5df93f1e75875d85430e743e25525))
* **api:** grade open questions with AI and manage them from the CRM API ([c2cbecc](https://github.com/mastoreto/elancla/commit/c2cbecceae90f3f2990df10caa87efc31f279193))
* **api:** up to three reminders per person plus a release notice for Web Push ([710de96](https://github.com/mastoreto/elancla/commit/710de96f9fc84dc894e858183ea12acfc3a2395c))
* **api:** write the challenge questions from the NVI read from YouVersion ([601181d](https://github.com/mastoreto/elancla/commit/601181d30566095f40a5dd9320ec51c5c31959eb))
* **contracts:** add open question contracts and open items in the quiz DTOs ([e66b710](https://github.com/mastoreto/elancla/commit/e66b7103b83a5da1a6f083441379c7c7205c2285))
* **crm:** add the challenge churches page with codes, fair-play notice and first admin ([4d52f01](https://github.com/mastoreto/elancla/commit/4d52f017d7bafb2d08926fe83521d3fd09d735a6))
* **crm:** author open questions and review their written answers ([b77a625](https://github.com/mastoreto/elancla/commit/b77a625369ad8dda40e2f8201a480b1a51c7a621))
* **db:** add churches, in-app admins and forgiven quiz penalties to the challenge ([4185497](https://github.com/mastoreto/elancla/commit/41854973e2d5ce95113bd6e8605081f718af4bab))
* **db:** add grace-save recovery on challenge progress and streak graces table ([c20cf0b](https://github.com/mastoreto/elancla/commit/c20cf0b561f93ed726e9de44ecdd265466a2b10d))
* **db:** add open questions and open answers tables ([7554a8c](https://github.com/mastoreto/elancla/commit/7554a8c331cc4972dd2210737285f0af16d08c70))
* **desafio-app:** add churches, church ranking, admin screens and fair-play notice to the app ([3c3da6d](https://github.com/mastoreto/elancla/commit/3c3da6dfc30933ac37d7a023d2c4b2b6f12cc9b3))
* **desafio-app:** announce the grace save and show late days at half points in the app ([e47825c](https://github.com/mastoreto/elancla/commit/e47825c8ff0b9a8dc930159e3b8c3660ee460c8d))
* **desafio-app:** answer open questions in the quiz and show their feedback ([a379b50](https://github.com/mastoreto/elancla/commit/a379b50b175c75b770f6589872885645d7a958bb))
* **desafio-app:** up to three local reminders and a release notice ([e672a9c](https://github.com/mastoreto/elancla/commit/e672a9ce78ddec90cb7fc4d5552a093cbf6b4941))
* **desafio:** add churches, invitation link, church ranking and admin to the site ([59f59b3](https://github.com/mastoreto/elancla/commit/59f59b3af4e2cfffa39371ecb0ec35b4050e0f81))
* **desafio:** announce the grace save and show late days at half points on the site ([c5d1cb4](https://github.com/mastoreto/elancla/commit/c5d1cb4f4e0bed2f885acb718467b778aef71e69))
* **desafio:** answer open questions on the quiz page and show their feedback ([d4a2bfa](https://github.com/mastoreto/elancla/commit/d4a2bface5fe0dfb45c05c31dc388a84031f6203))
* **desafio:** ask for a two-step confirmation in a dedicated account and privacy screen ([33a8b5e](https://github.com/mastoreto/elancla/commit/33a8b5eee9507a7536f5db824819711412aac657))
* **desafio:** up to three reminders and a release notice on the settings page ([0adbaa7](https://github.com/mastoreto/elancla/commit/0adbaa7f3e7f199d903ebda7b82149a846c8df55))

### Bug Fixes

* **crm:** open questions page passes plain filter URLs; exact code field in e2e ([4ddd5bb](https://github.com/mastoreto/elancla/commit/4ddd5bbac7a216f8d096fc2085ecf5a9d050d511))
* **db:** strip the Prisma update notice from the open questions migration ([7939d78](https://github.com/mastoreto/elancla/commit/7939d78af60533e881807ae909c51392fa8f5bad))

## [0.2.25](https://github.com/mastoreto/elancla/compare/v0.2.24...v0.2.25) (2026-12-15)

### Bug Fixes

* **web:** caption the shared Christmas file with the invitation link on Android ([56239c6](https://github.com/mastoreto/elancla/commit/56239c625210f582f739f1ec9d3f9389540e4871))

## [0.2.24](https://github.com/mastoreto/elancla/compare/v0.2.23...v0.2.24) (2026-12-15)

### Bug Fixes

* **web:** separate Christmas image and video share buttons, each sharing its file alone ([eb3385d](https://github.com/mastoreto/elancla/commit/eb3385dcbe23c80ad7bd1fb45f4d0fb52b573073))

## [0.2.23](https://github.com/mastoreto/elancla/compare/v0.2.22...v0.2.23) (2026-12-15)

### Features

* **web:** share the Christmas story video and invitation image together, with the link as text ([4997183](https://github.com/mastoreto/elancla/commit/499718397a32eed3ffcc75915a764d31fad69870))

## [0.2.22](https://github.com/mastoreto/elancla/compare/v0.2.21...v0.2.22) (2026-12-15)

### Features

* **api:** a church guide for the AI-written challenge questions ([bb440be](https://github.com/mastoreto/elancla/commit/bb440beadb37b565301702f8082a5178805e2d05))
* **api:** a script to copy a challenge edition to another year ([0e8e9c7](https://github.com/mastoreto/elancla/commit/0e8e9c7e76d8e3bf7b9b5c31effb0fc733eb09fb))
* **desafio-app:** an icon in the summer challenge look, sun and anchor on sky (0.6.1) ([d0c6a81](https://github.com/mastoreto/elancla/commit/d0c6a814e0e43f24773dfa5a35bf06b50db9593c))

## [0.2.21](https://github.com/mastoreto/elancla/compare/v0.2.20...v0.2.21) (2026-12-14)

### Features

* **crm:** the challenge address in its own settings page, with the Google redirect URI ([c8b019f](https://github.com/mastoreto/elancla/commit/c8b019fe95d065770f06f2f226f4c29b857aa53f))

## [0.2.20](https://github.com/mastoreto/elancla/compare/v0.2.19...v0.2.20) (2026-12-14)

### Features

* **api:** Google sign-in of the challenge runs on the server with the platform client ([bf309a0](https://github.com/mastoreto/elancla/commit/bf309a07805bc1c545f537af63d6cab6ce458f6d))
* **desafio-app:** Google sign-in through the API in a browser tab, no Google SDK (0.6.0) ([9d2347a](https://github.com/mastoreto/elancla/commit/9d2347a346ed0715f9645188cc18a2e3f4b500b9))
* **desafio:** Google sign-in through the API callback, no Google script on the site ([aaff5a5](https://github.com/mastoreto/elancla/commit/aaff5a555755dfdae04a9a5188de15605b32b7af))
* **emails:** the challenge code email in the summer challenge look ([0611d47](https://github.com/mastoreto/elancla/commit/0611d47b0e07da0a4e5f53bc9024a36a281e17b1))

### Bug Fixes

* **desafio-app:** block only the photo and video permissions (0.5.2) ([4031808](https://github.com/mastoreto/elancla/commit/4031808d2c62feb0f84c4fbf7c03c826f8acfc27))
* **desafio-app:** block permissions the app never uses (0.5.1) ([2f2efd1](https://github.com/mastoreto/elancla/commit/2f2efd1a0c1dc5981e0af78304bdef6a7975ac03))
* **desafio-app:** say why Google sign-in failed and document its setup ([a473d8f](https://github.com/mastoreto/elancla/commit/a473d8f53c294e9456cf3f06889e17c9522a0b15))

## [0.2.19](https://github.com/mastoreto/elancla/compare/v0.2.18...v0.2.19) (2026-12-13)

### Features

* **api:** between editions serve the last one that ran, archived; retry a cold public API ([0ea14fb](https://github.com/mastoreto/elancla/commit/0ea14fb1f5e1947708cb4443a3d790b5c6d43253))
* **desafio-app:** between editions screens and a read-only archived edition (0.5.0, versionCode 9) ([58560cd](https://github.com/mastoreto/elancla/commit/58560cd1db1763bf13a9a2ffdbd1e10c5af7614a))
* **desafio:** between editions, the upcoming countdown and the last edition read-only ([6e38abf](https://github.com/mastoreto/elancla/commit/6e38abfdba9dabe63cc768f2eb9bb797477043ab))

### Bug Fixes

* **desafio-app:** lowercase the start date mid-sentence and match the site's quiz tile ([f54a344](https://github.com/mastoreto/elancla/commit/f54a34449dc3f1e37385f55d357a243ef3358698))

### Refactors

* **desafio:** share the countdown target between the site and the app ([c971d94](https://github.com/mastoreto/elancla/commit/c971d94e4de932419b15713df8032132631831a4))

## [0.2.18](https://github.com/mastoreto/elancla/compare/v0.2.17...v0.2.18) (2026-12-13)

### Features

* **desafio-app:** softer quiz warning (0.4.0, versionCode 8) ([4dabe81](https://github.com/mastoreto/elancla/commit/4dabe810d49ed38122c399a5e988aa798775ea17))
* **desafio:** suggest installing the app, hide Hotjar's feedback tab, softer quiz warning ([525e79e](https://github.com/mastoreto/elancla/commit/525e79ec654e574ad98a64452d4f521a109ceabe))

## [0.2.17](https://github.com/mastoreto/elancla/compare/v0.2.16...v0.2.17) (2026-12-13)

### Features

* **api:** assign adaptive quizzes from the approved question bank ([b7feb7a](https://github.com/mastoreto/elancla/commit/b7feb7af37bd81aee6c2e7bda0edfd9f403ab3f1))
* **api:** build passage text from OSIS passages ([3070e42](https://github.com/mastoreto/elancla/commit/3070e426a5621a94633ac638b9392901f2b85895))
* **api:** expose repetition, hardest questions, flagged attempts and penalties ([3d59e96](https://github.com/mastoreto/elancla/commit/3d59e96b512d2c8050edbb279aec0ad9ccb2d8a5))
* **api:** generate and review the challenge question bank ([b04607e](https://github.com/mastoreto/elancla/commit/b04607e3c6ff47b95d1dd977ee4db4322be4e7c9))
* **api:** grade challenge quizzes on the server with penalties for leaving ([9372e6b](https://github.com/mastoreto/elancla/commit/9372e6b21969ddf76380bb32c17af98e579caf60))
* **api:** let the devotional import skip images ([ddf713b](https://github.com/mastoreto/elancla/commit/ddf713bf6a86712a0484f80a5608ce1a910a7a29))
* **api:** record the tokens a question batch used in the audit ([692f34a](https://github.com/mastoreto/elancla/commit/692f34a896faf8c21dffb0218e1f227f09391f0e))
* **api:** tell clients when the quiz of a day was answered ([de1d6db](https://github.com/mastoreto/elancla/commit/de1d6db113f85045a0d1255c9119540a316e048c))
* **challenge:** add Google sign-in for participants on the API and the site ([28c5e9d](https://github.com/mastoreto/elancla/commit/28c5e9d4df6828a498001040a91ed6eede4b59b6))
* **content:** read the Bible text from YouVersion and share the challenge logic ([dea32af](https://github.com/mastoreto/elancla/commit/dea32affdafdbeaeef2f54f329d0e3b1dc88f015))
* **contracts:** add the question bank contracts and audit actions ([2200698](https://github.com/mastoreto/elancla/commit/2200698b83fc05e82df2be8cbebb465a9454f95f))
* **contracts:** add toUsfm and passage reading-time utils ([c47c3b4](https://github.com/mastoreto/elancla/commit/c47c3b414dbabef2202360dccfff77215df6c972))
* **contracts:** score quizzes in half points and add the quiz attempt contracts ([56116ee](https://github.com/mastoreto/elancla/commit/56116eec8bc4f6fab88fae2b4ecc7f1145445a1e))
* **crm:** review and generate the challenge question bank ([57db565](https://github.com/mastoreto/elancla/commit/57db56565ff4463f796ae2a6c9dadda627ee688e))
* **crm:** show ranking points with halves ([c1b55ac](https://github.com/mastoreto/elancla/commit/c1b55ac927c710fe450db6480d2c785da2288174))
* **crm:** show repetition, missed questions, flagged attempts and penalties ([07dfe27](https://github.com/mastoreto/elancla/commit/07dfe27afd2df78d4aca9e76290cefc372e98268))
* **db:** add the bible_verses reference table ([4a01a7c](https://github.com/mastoreto/elancla/commit/4a01a7ce24be2f3bbf17abf13115f3622efc3ce7))
* **db:** add the challenge question bank and its batch tables ([614a3a2](https://github.com/mastoreto/elancla/commit/614a3a2d70ce49831de3afeda4815ca560522ad9))
* **db:** add the challenge quiz attempts table ([f5b73b9](https://github.com/mastoreto/elancla/commit/f5b73b982c303c4ab9ed6e07761abcc2c987ef08))
* **db:** store the level and the assigned questions on a quiz attempt ([7f8006a](https://github.com/mastoreto/elancla/commit/7f8006a4fb6cecd71962d9ad4bc19f30a3378865))
* **desafio-app:** add Google sign-in, tab icons and ranking, plural and quiz text fixes ([5bd6c64](https://github.com/mastoreto/elancla/commit/5bd6c64ffa791ebc259dffa144a7df94b5b48fd9))
* **desafio-app:** build the full Android app on Expo Router ([d0e3b32](https://github.com/mastoreto/elancla/commit/d0e3b32e0d2cdf11c5fa438641f951276ad78122))
* **desafio-app:** grade the quiz on the server, block captures and count leaves ([53495eb](https://github.com/mastoreto/elancla/commit/53495eb6d8f597e29dc8aecf2eeb570187aef6da))
* **desafio-app:** read the day's passage in the devotional and gate mark-as-read ([78e56ed](https://github.com/mastoreto/elancla/commit/78e56edf7e5e81e0725ecaae1b7847ea73c32b4b))
* **desafio-app:** redesign the app and read the Bible inside it (0.3.0) ([82fad42](https://github.com/mastoreto/elancla/commit/82fad42251ac1fd060c4bf9fabe99e4872e3d65b))
* **desafio:** grade the quiz on the server with a warning and leave detection ([6450f47](https://github.com/mastoreto/elancla/commit/6450f47dd263d58dfe83aeffcdc4880a5fbc4ec9))
* **desafio:** in-page Bible passage reader with reading gate (D-66) ([5607fc8](https://github.com/mastoreto/elancla/commit/5607fc8b6828f144c724233ac5bb565fcc1e0f8a))
* **desafio:** let the Android app use the BFF with a header token and content routes ([454111a](https://github.com/mastoreto/elancla/commit/454111a9868d7d6169547eefd95aa277bc2895d2))
* **desafio:** rebuild the site on the new design with an in-site Bible ([12c54a9](https://github.com/mastoreto/elancla/commit/12c54a9b2b281a0c7d4db9367f3e159cc51b4409))
* **desafio:** show the quiz level and what each question is worth ([c7e30fc](https://github.com/mastoreto/elancla/commit/c7e30fcfdac5e367c914ef7c75477efc1746c7fe))
* **scripts:** import the RV1909 and load it in the e2e seed ([00bea10](https://github.com/mastoreto/elancla/commit/00bea109970b35abccd1293a1d2008321a4b4d1e))

### Bug Fixes

* **crm:** say 'Llegó 1 pregunta nueva' after refreshing the question batches ([2ec3e2b](https://github.com/mastoreto/elancla/commit/2ec3e2b0aaec98eed90d466005df1f40d1e570bc))
* **desafio-app:** pluralize without Intl.PluralRules, which Hermes lacks ([4a3f050](https://github.com/mastoreto/elancla/commit/4a3f0505cc47a079f80d05d9c7e651ee9c67dea6))
* **desafio:** export signInWithGoogle from the challengeApi barrel ([4ec20c0](https://github.com/mastoreto/elancla/commit/4ec20c0c7f29017559eee55adc965ace6c0bc0a4))

### Refactors

* **contracts:** share the quiz countdown format between the site and the app ([e152e30](https://github.com/mastoreto/elancla/commit/e152e300ce81c149318bf841da72a537aea4516e))

## [0.2.16](https://github.com/mastoreto/elancla/compare/v0.2.15...v0.2.16) (2026-12-11)

### Features

* **api:** release challenge content by edition mode and add quiz days ([3d70ff3](https://github.com/mastoreto/elancla/commit/3d70ff37f803e7037bcea6c62f936b4c361ee6f1))
* **api:** score challenge progress and rank participants by week ([1693f1c](https://github.com/mastoreto/elancla/commit/1693f1c6f6265b369a4388d6a85e929d34229a6b))
* **crm:** add the daily content list and quiz editor for the summer challenge ([1182bfa](https://github.com/mastoreto/elancla/commit/1182bfab10c01313627d1dc702608983f5b3af2d))
* **crm:** challenge section with participants, stats, badge settings and quizzes (WS2, D-62) ([231317e](https://github.com/mastoreto/elancla/commit/231317e6c0a558b6a2e56b06995c566e15b9267e))
* **crm:** pick the challenge edition dates as one range ([f40dcfd](https://github.com/mastoreto/elancla/commit/f40dcfd69c302dd1a3038b900de8a130b09e9da8))
* **crm:** split the challenge edition settings into tabs ([f6546af](https://github.com/mastoreto/elancla/commit/f6546afb2d8d0e9d4cd31a7c32d5f820e063e3fc))
* **crm:** split the summer challenge into summary, editions and participants pages ([7352857](https://github.com/mastoreto/elancla/commit/7352857fad6097e03c0a8914b91506e3d1211680))
* **crm:** type a passage and pick reading days by challenge day ([4466254](https://github.com/mastoreto/elancla/commit/44662540003e0bd35e94373d77d30cfb1253ae8e))
* **desafio:** participant progress, quiz, sign-up and web push via a BFF (WS3) ([707a970](https://github.com/mastoreto/elancla/commit/707a97099db4bedc7f48850488d6fc8dd73105ea))
* **desafio:** show points and the weekly ranking in the CRM and the site ([7106b8c](https://github.com/mastoreto/elancla/commit/7106b8c40ea33eac0114b9884509de9732245bf8))
* **desafio:** show standalone quiz days and link quizzes with their articles ([74a8522](https://github.com/mastoreto/elancla/commit/74a852281a2e4942f91d5c935b62abce5ab9d455))

### Bug Fixes

* **crm:** list the summer challenge under Contenido, after Calendario ([b09f3c0](https://github.com/mastoreto/elancla/commit/b09f3c0f70a5a3230696fd1a8d2fbcf6d933f245))
* **crm:** name each quiz question group by its legend ([433de39](https://github.com/mastoreto/elancla/commit/433de39c47378a2a26b145f3e9a056216588a6f2))

## [0.2.15](https://github.com/mastoreto/elancla/compare/v0.2.14...v0.2.15) (2026-12-11)

### Features

* **api:** challenge participants, progress, email codes and web push reminders (D-62–D-64) ([87f0e4c](https://github.com/mastoreto/elancla/commit/87f0e4ca3f1c6bde516ea70b57a977b627a73b86))
* **challenge:** participant contracts, quiz, badge and reminder hour (D-62–D-65) ([9d959ef](https://github.com/mastoreto/elancla/commit/9d959ef694f5ba657956d776e0360979adcd7ef8))
* **desafio-app:** Android teaser to open the Play closed test (WS0, D-65) ([c3db2e9](https://github.com/mastoreto/elancla/commit/c3db2e9ea0f117e7da9cec64aa0b7e95e3b6cdc0))
* **desafio-app:** use the El Ancla anchor-cross on white as the app icon ([d706a3a](https://github.com/mastoreto/elancla/commit/d706a3abff3befa224b489807e05d110ca1208fb))
* **desafio:** account deletion page for the Play listing (D-62) ([0b38c29](https://github.com/mastoreto/elancla/commit/0b38c2974b9909b9a20244c42265587907538429))

## [0.2.14](https://github.com/mastoreto/elancla/compare/v0.2.13...v0.2.14) (2026-12-10)

### Features

* **web:** keep a nav pill to the event while its themed announcement is current ([172e636](https://github.com/mastoreto/elancla/commit/172e636e6049cd958914230558bdd5df987d38c6))

## [0.2.13](https://github.com/mastoreto/elancla/compare/v0.2.12...v0.2.13) (2026-12-10)

### Features

* **contracts:** let an announcement pick an event theme ([36b3a9e](https://github.com/mastoreto/elancla/commit/36b3a9e9874983ed737eb0d56cbf98f8b990993c))
* **crm:** choose the announcement style (classic or Christmas) ([0929c71](https://github.com/mastoreto/elancla/commit/0929c71c651f2b00fb5979860d2fde317e721896))
* summer challenge announcement theme, sharing the challenge brand through site-ui ([5f006f4](https://github.com/mastoreto/elancla/commit/5f006f42c85450b280f262b8a93206fb0a9be60a))
* **web:** draw announcements with their event's design, starting with Christmas ([85c0ac0](https://github.com/mastoreto/elancla/commit/85c0ac047e88424ddbdf4a429bec928587620bff))

## [0.2.12](https://github.com/mastoreto/elancla/compare/v0.2.11...v0.2.12) (2026-12-10)

### Bug Fixes

* **crm:** let a person take a role without a title ([f2c2b3a](https://github.com/mastoreto/elancla/commit/f2c2b3ac00465730c7707aecfcf83cd74848a9d2))

## [0.2.11](https://github.com/mastoreto/elancla/compare/v0.2.10...v0.2.11) (2026-12-10)

### Bug Fixes

* **crm:** disable the website visibility switch until the role has a title ([4e2614d](https://github.com/mastoreto/elancla/commit/4e2614d98aedaa5243dfc7019c46b6304e21940b))
* **crm:** keep the devotional-author role when saving a person ([de5faf7](https://github.com/mastoreto/elancla/commit/de5faf7edcb4272ecebb280a13a16d7cbe1e519d))
* **infra:** let s3-init re-run when the buckets already exist ([ec64569](https://github.com/mastoreto/elancla/commit/ec64569796a6ed7e2261048224d4f81630f6c6f4))

## [0.2.10](https://github.com/mastoreto/elancla/compare/v0.2.9...v0.2.10) (2026-12-10)

### Bug Fixes

* **web:** hide podcasts everywhere while no show is public ([941f388](https://github.com/mastoreto/elancla/commit/941f388a6dee5495ccf4d2ea54df8bb8858cb9e1))
* **web:** sermons page says 'coming soon' instead of inviting to browse when there are none ([04d0512](https://github.com/mastoreto/elancla/commit/04d05126137bc3adde7e9ef1c3d0039f8b22e388))

## [0.2.9](https://github.com/mastoreto/elancla/compare/v0.2.8...v0.2.9) (2026-12-09)

### Features

* **web:** Christmas theme for the loading screen on /navidad ([ecdcaf4](https://github.com/mastoreto/elancla/commit/ecdcaf4a31f6d64eb49a4d7ad61867137068ad22))
* **web:** friendlier invite line in the story video ([468fb89](https://github.com/mastoreto/elancla/commit/468fb891a7b717387c2c4e6ad3492859d3bc6c5c))
* **web:** the start screen is the story's waiting frame and carries on into it ([c796723](https://github.com/mastoreto/elancla/commit/c7967237ac7267fcd76a47ce334d7e4464361d93))

### Bug Fixes

* **web:** sideways the start screen asks for a tap anywhere, and only a tap starts the story ([60090ca](https://github.com/mastoreto/elancla/commit/60090caf2e3039621bfe2f04121fb0c4184565d0))
* **web:** the Christmas story starts only on a tap, full screen and with music ([43e1fbc](https://github.com/mastoreto/elancla/commit/43e1fbcbe8aee21c24d040f2e5d017723c54d39d))

## [0.2.8](https://github.com/mastoreto/elancla/compare/v0.2.7...v0.2.8) (2026-12-09)

### Features

* **web:** a gentler face for the child and walking animals in the story video ([a3b198e](https://github.com/mastoreto/elancla/commit/a3b198e50ed4c9ecf3f7529448411ef0b1a37564))
* **web:** animate the camels' and sheep's legs while they walk ([2c8b0c6](https://github.com/mastoreto/elancla/commit/2c8b0c6a444bb4bb74db66ccfe3d7d2a1b59b6bc))
* **web:** animate the myrrh's scent and give the camels a long muzzle ([f9aad9a](https://github.com/mastoreto/elancla/commit/f9aad9ad97d8285a20e37e6d784b391d1c03006a))
* **web:** draw the desert, the wise men, the shepherds and the stable on the share image ([c160ce3](https://github.com/mastoreto/elancla/commit/c160ce3eac80633afb43d0754496e364116745e2))
* **web:** let visitors download the Christmas story video ([0ac707d](https://github.com/mastoreto/elancla/commit/0ac707d867c232b0e696bb283f44bb027f911343))
* **web:** raise every Christmas scene to the gaze and palace quality bar ([146edbd](https://github.com/mastoreto/elancla/commit/146edbdaae0b4f24fa0de56f89743b05b9d8908f))
* **web:** refresh the Christmas story video with the new figures and desert ([917053a](https://github.com/mastoreto/elancla/commit/917053ad8a1f8bd17fb2ca97960d54a5b064efd4))
* **web:** richer aerial nativity and a story video that ends at the stable ([825b04f](https://github.com/mastoreto/elancla/commit/825b04fae7a2ab664a30fed2f0b5ac51f71bfda5))
* **web:** show the child feet first in the gaze scene and complete the figures ([5bd60c8](https://github.com/mastoreto/elancla/commit/5bd60c874a0a5bd363d726c5bb26a46439eeeb97))
* **web:** start the Christmas story full screen, end it upright and remember it was seen ([5a748e2](https://github.com/mastoreto/elancla/commit/5a748e290ece2e07bedb9232d9f9d2d944dc9ea8))
* **web:** story video shows how to watch the animated invitation ([f87ea39](https://github.com/mastoreto/elancla/commit/f87ea397b1ad9ec0591e91013fed42a06178194f))

### Bug Fixes

* **web:** always leave full screen and hide the story when it ends ([2ee6ced](https://github.com/mastoreto/elancla/commit/2ee6ced31fb1f6f5dc9f5aa433024e5e13636e1f))
* **web:** compact replay button on phones and restart the song with the story ([294f735](https://github.com/mastoreto/elancla/commit/294f7352a5f9646ef0a97990ee209a92f563490a))
* **web:** draw real beards and give Herod a palace hall ([ddbefc0](https://github.com/mastoreto/elancla/commit/ddbefc0505c1ec733668e4d95ca0df70848c24e3))
* **web:** draw the camels as real dromedaries ([f942b84](https://github.com/mastoreto/elancla/commit/f942b84af724f0dfa74fda34beee8f625aaf0282))
* **web:** draw the child as a newborn boy ([2d70f41](https://github.com/mastoreto/elancla/commit/2d70f413a8dd50ce4d922e34603e89132521acc5))
* **web:** give the camels a muzzle and every figure both eyes ([3ab7259](https://github.com/mastoreto/elancla/commit/3ab7259b5be43897025e4ddb0a452b3c08f7f3f3))
* **web:** move the rising scent from the myrrh to the frankincense ([acb05ee](https://github.com/mastoreto/elancla/commit/acb05ee6f4a8963bfb5713cbc7a630c3b4d3f897))
* **web:** replay the story reliably and keep it in landscape while it plays ([0297ed5](https://github.com/mastoreto/elancla/commit/0297ed5a80cf072e922155fc5e5c03ce5ee76887))
* **web:** start the story when the phone is turned sideways on the start screen ([f15e46e](https://github.com/mastoreto/elancla/commit/f15e46e8551cdfee3b49c827d30721399ae19c1c))

## [0.2.7](https://github.com/mastoreto/elancla/compare/v0.2.6...v0.2.7) (2026-12-08)

### Features

* **web:** add the animated Christmas invitation page at /navidad ([8a4def2](https://github.com/mastoreto/elancla/commit/8a4def230fed4e1a4906986e97e5735d153c706d))
* **web:** add the Christmas background song with a play/pause button ([e72e925](https://github.com/mastoreto/elancla/commit/e72e925cf501f8d915a9efd71038c4151d6c61ff))
* **web:** bow the ox and donkey towards the manger ([5bd9bc4](https://github.com/mastoreto/elancla/commit/5bd9bc459584cb1b9ed4a010c4b66c8da5610581))
* **web:** give the Christmas page a share card with the star over the stable ([c7f0c0c](https://github.com/mastoreto/elancla/commit/c7f0c0c0bc8c833ddfe9637dfdcc608260318966))
* **web:** living star, drawn cross, landing-style invitation with the gold anchor ([239d4e8](https://github.com/mastoreto/elancla/commit/239d4e8f1c7a08f4c1f7d7e0371eaea5a89e4a7b))
* **web:** play the Christmas story full screen and ask phones to rotate first ([7e6f77b](https://github.com/mastoreto/elancla/commit/7e6f77b814c4c20316c19b20ee7ff8288d861ba2))
* **web:** present the Christmas story as a fixed layer that reveals the invitation ([fc9e20f](https://github.com/mastoreto/elancla/commit/fc9e20feb7c7fa050a6014f5106f8d5d91dd4954))
* **web:** turn the Christmas invitation into a star-guided scroll tour with a share image ([70071d2](https://github.com/mastoreto/elancla/commit/70071d26feac22da8353dfc3249a18fd4c9fddbd))
* **web:** walk the Christmas tour along a road to the stable ([d2a8d86](https://github.com/mastoreto/elancla/commit/d2a8d86b46eab0254baf7b6e769dc21c1340da61))

### Bug Fixes

* **web:** ground the Christmas scenes and give the nativity figures their own look ([7f41a4a](https://github.com/mastoreto/elancla/commit/7f41a4a5d52cce73160d6998995bce88b6d28efa))

### Refactors

* **web:** share the Google Maps directions and embed URLs ([2c30e91](https://github.com/mastoreto/elancla/commit/2c30e91040ce8623ed12b1c94343032304d0f6b8))

## [0.2.6](https://github.com/mastoreto/elancla/compare/v0.2.5...v0.2.6) (2026-12-08)

### Features

* **web:** add the share bar to the visit page ([7af02bc](https://github.com/mastoreto/elancla/commit/7af02bcffba50d8fdd21caa0a5dd8b409cd7eab6))

## [0.2.5](https://github.com/mastoreto/elancla/compare/v0.2.4...v0.2.5) (2026-12-07)

### Features

* **api:** add the summer challenge editions and devotionals (D-61) ([cfd6bf6](https://github.com/mastoreto/elancla/commit/cfd6bf632db82103b3d5393a521124c96441272c))
* **api:** give each public site its own site keys (D-60) ([426426a](https://github.com/mastoreto/elancla/commit/426426ade36af659935b95e173c4a5d22b8deb67))
* **api:** import the summer challenge devotionals from the legacy Sanity project ([a42bd5b](https://github.com/mastoreto/elancla/commit/a42bd5bfa0a14b70d3a5b8b6cb07ffc6f4dc8853))
* **api:** serve the summer challenge to its own site key and link it from the main site ([5f8691d](https://github.com/mastoreto/elancla/commit/5f8691df867388399dbdbfbe2126b3c3a9182ab6))
* **crm:** manage the summer challenge editions and devotionals ([ebfc896](https://github.com/mastoreto/elancla/commit/ebfc896f4e6b8851e59d57119eab140ab9765256))
* **desafio:** add the summer challenge site on our CMS ([684d394](https://github.com/mastoreto/elancla/commit/684d3947050647ba5d42f19b9001ed40f5681d1c))
* **web:** link the summer challenge from the main site while an edition is active ([6b3f33b](https://github.com/mastoreto/elancla/commit/6b3f33baab276ebcf9a5dec06d9734f16d254df4))

### Bug Fixes

* **web:** allow GA4 collect endpoints in the CSP connect-src ([724eec4](https://github.com/mastoreto/elancla/commit/724eec47dea4fe393cec54553a9f16fc7a8e7183))

### Refactors

* **web:** share the wordmark, anchor, GTM and brand fonts through @ancla/site-ui ([aeb00ae](https://github.com/mastoreto/elancla/commit/aeb00aed7eb81473618838226bc9ee210e3e1a6e))

## [0.2.4](https://github.com/mastoreto/elancla/compare/v0.2.3...v0.2.4) (2026-12-06)

### Bug Fixes

* **web:** build the blog hero facts from the real series and categories ([f53ea3f](https://github.com/mastoreto/elancla/commit/f53ea3fd63969a0373401b11fd50248c6680da78))

## [0.2.3](https://github.com/mastoreto/elancla/compare/v0.2.2...v0.2.3) (2026-12-06)

### Bug Fixes

* **web:** say printed calendar requests are closed instead of showing a dead form ([42a8d12](https://github.com/mastoreto/elancla/commit/42a8d1230e69fe1647b6ff01c03468349d6ab9bb))

## [0.2.2](https://github.com/mastoreto/elancla/compare/v0.2.1...v0.2.2) (2026-12-06)

### Features

* **crm:** edit list items in a side sheet instead of inline forms ([1e82cc2](https://github.com/mastoreto/elancla/commit/1e82cc2355cd1394a75da67a5a75a8fb8995eb20))
* **crm:** replace native date inputs with a custom date picker ([eeb73e2](https://github.com/mastoreto/elancla/commit/eeb73e2d2036633f97c770926673467fee887f3b))
* **crm:** show blog posts as a table with row actions ([3d84aef](https://github.com/mastoreto/elancla/commit/3d84aef35f4992032aef22cc6988e94b39b0c46e))
* **crm:** show the breadcrumb trail and a back link in the dashboard header ([88c76fb](https://github.com/mastoreto/elancla/commit/88c76fbb3ce737eb5dbf139da3cb98b2a44d115c))

### Refactors

* **crm:** show the content lists as tables with column headers ([f37bb24](https://github.com/mastoreto/elancla/commit/f37bb2445703bda556516696c93a9abb2f179368))

## [0.2.1](https://github.com/mastoreto/elancla/compare/v0.2.0...v0.2.1) (2026-12-06)

### Features

* **api:** show activities on home and expire them by date ([6211c85](https://github.com/mastoreto/elancla/commit/6211c85bf0c994194bd559b9cc9600d85b71cc4e))
* **crm:** choose home activities and set their validity window ([00a15c3](https://github.com/mastoreto/elancla/commit/00a15c303330874c25abac9f5ba9f8c0cc83b0a6))
* **db:** add home flag and validity window to recurring activities ([4c2265e](https://github.com/mastoreto/elancla/commit/4c2265e65f4c17e6bf7c906f16211ec24fd5be18))
* **web:** build the home schedule from the activities marked for it ([4f5e4ef](https://github.com/mastoreto/elancla/commit/4f5e4efeee37778da44930d1d58d2d6f114a10a5))

### Bug Fixes

* **contracts:** default the new recurring activity fields so older bodies stay valid ([60ed782](https://github.com/mastoreto/elancla/commit/60ed7824669210ad20d0d9a9df7e7d864878f7a8))
* **web:** keep the closing copy whole when no activity is marked for home ([b79e3db](https://github.com/mastoreto/elancla/commit/b79e3dbd85b68e4f5951c6cdef7a0c3ad6093b5d))

## [0.2.0](https://github.com/mastoreto/elancla/compare/v0.1.0...v0.2.0) (2026-12-04)

### Features

* **api:** add a maintenance preview key traded for a revocable token ([143497c](https://github.com/mastoreto/elancla/commit/143497c66ee2a208400adf2d2f567124f463c85f))
* **content:** grant and check the maintenance preview from the web ([850ba3f](https://github.com/mastoreto/elancla/commit/850ba3f313b4ac09bc76119710d785558e4b4883))
* **crm:** set or remove the maintenance preview key on the site status card ([c76c5d9](https://github.com/mastoreto/elancla/commit/c76c5d9ba22ee189f1a7ce7fcdbeeb73ab83c93b))
* **web:** let preview key holders see the live site during maintenance ([4f32b09](https://github.com/mastoreto/elancla/commit/4f32b0951ae483ae2b76177d9d8dbc5fbbf4e21d))

### Bug Fixes

* **build:** pass the CRM runtime variables through Turborepo's strict env mode ([0849484](https://github.com/mastoreto/elancla/commit/08494846292b6c7e6469d40eb16a9a3c50f39f0f))
* **web:** keep a page's own X-Robots-Tag outside production ([654557a](https://github.com/mastoreto/elancla/commit/654557ae836bf05fd5c232bfbe334b662875b24d))

## 0.1.0 (2026-12-04)

First release: the new public website of Iglesia Bautista El Ancla and the CRM to run its content.

### Website (`apps/web`)

* New site on the "obra" design: landing (hero, doctrines, ministries, first Sunday), about us, statement of faith, visit page with FAQ, yearly calendar with `.ics`, 404 and site status screens.
* Content from the CRM through the public API: blog with series, categories and reading time; sermons with series, preachers and passages; podcasts; ministries; simple pages (privacy policy).
* Newsletter sign-up with double opt-in, one-click unsubscribe and recorded consent (Law 18.331).
* Scheduled announcements in a modal, once per visit until closed.
* Share links (Facebook, Instagram, WhatsApp, copy link) on posts, sermons and podcasts.
* Spanish, Portuguese and English; smooth section links from the nav, also from other pages.
* SEO and AEO: canonical and hreflang, Open Graph, JSON-LD, sitemap, `llms.txt` and `llms-full.txt`; only the production domain is indexable.
* Google Tag Manager on the production domain only.
* Performance and accessibility: self-hosted fonts, right-sized images, Lighthouse desktop 100 in accessibility, best practices and SEO.

### CRM (`apps/crm`) and API (`apps/api`)

* Authentication with two-factor, invitations, roles and permissions per resource, audit log.
* Editorial workflow (draft, review, publish, pause) for posts, ministries, events, sermons, podcasts, simple pages and announcements.
* Site settings, sections status (active, maintenance, out of service), people and team, visit FAQ.
* Calendar: worship schedule, yearly events, reminders.
* Sermons and podcasts from YouTube links, with platform data refresh.
* Newsletter: subscribers, rich-text issues with selected posts, preview, test send, send and resume.
* Announcements with validity window and priority, edited in the church's time zone.
* Media uploads to S3-compatible storage with public and private buckets.

### Operations

* PostgreSQL with Row Level Security on every table and separate migration and runtime roles.
* CI on the `develop → main` PR (quality, database, tests, e2e, version), Husky hooks on every commit and push.
* Migrations from GitHub Actions on push to `develop` (staging) and `main` (production).
* Daily database backup encrypted with `age`, restore script and monthly restore reminder.
* Security headers (CSP, HSTS, COOP) and runbooks for provisioning and secret rotation.
