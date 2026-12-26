# Changelog

## [0.4.0](https://github.com/AIssoufi/fanal/compare/api-v0.3.0...api-v0.4.0) (2026-12-26)


### Features

* **api:** delete media files through the queue ([4802396](https://github.com/AIssoufi/fanal/commit/4802396d64dc5404e613c836fd4f5d653df77058)), closes [#263](https://github.com/AIssoufi/fanal/issues/263)
* **api:** keep the time zone of a daily post without author ([644956e](https://github.com/AIssoufi/fanal/commit/644956e9823d682fc0bacab929c1b1ddd8aa2c18)), closes [#263](https://github.com/AIssoufi/fanal/issues/263)
* **api:** let a member delete their account ([c63a4a6](https://github.com/AIssoufi/fanal/commit/c63a4a6f6b422be7adcdca4937bc90f036979143)), closes [#263](https://github.com/AIssoufi/fanal/issues/263)
* **api:** prove who a user is with Google before a deletion ([ba028ba](https://github.com/AIssoufi/fanal/commit/ba028bad5a55ba5d0522e005e8d3ba7aef1065cb)), closes [#263](https://github.com/AIssoufi/fanal/issues/263)
* **api:** refuse what locks the other visitors of the demo out ([a9d8c19](https://github.com/AIssoufi/fanal/commit/a9d8c193977e14a5ecce7fa4a0ae4a46f502b0c5)), closes [#291](https://github.com/AIssoufi/fanal/issues/291)
* **api:** send no waiting e-mail to a deleted account ([2f47ad0](https://github.com/AIssoufi/fanal/commit/2f47ad0c8f937e3768c21f6b09297f591ad042f9)), closes [#263](https://github.com/AIssoufi/fanal/issues/263)
* **api:** signal each reset of the demo to a heartbeat ([4d13ba0](https://github.com/AIssoufi/fanal/commit/4d13ba03f05c8c17ae64255eda45c4e096f45204)), closes [#262](https://github.com/AIssoufi/fanal/issues/262)
* **api:** store the proofs of an account deletion ([796cea9](https://github.com/AIssoufi/fanal/commit/796cea904868884f4c0ab84f8c13111094b5792b)), closes [#263](https://github.com/AIssoufi/fanal/issues/263)
* **web:** type the routes that delete an account ([2e31877](https://github.com/AIssoufi/fanal/commit/2e318771aac026440c71f045a1ccb7e5d9ea5e46)), closes [#263](https://github.com/AIssoufi/fanal/issues/263)


### Bug Fixes

* **api:** keep French punctuation with its word ([6f5787a](https://github.com/AIssoufi/fanal/commit/6f5787ac938980ac46b82bf14c6c11113efca232)), closes [#259](https://github.com/AIssoufi/fanal/issues/259)
* **api:** keep the colon of a refusal with its word ([841b62e](https://github.com/AIssoufi/fanal/commit/841b62ebd6bba950d2ad17d18f82395be15f1db2)), closes [#263](https://github.com/AIssoufi/fanal/issues/263)
* **api:** name the workspace alone in the invitation of a former member ([8026283](https://github.com/AIssoufi/fanal/commit/802628328608ea1034c7935474994a35179e4549))
* **api:** space the word Fanal of the e-mails as the wordmark token ([73da909](https://github.com/AIssoufi/fanal/commit/73da90955fc8098c177e901b4b3cce56805e7c48)), closes [#284](https://github.com/AIssoufi/fanal/issues/284)


### Documentation

* **api:** stop announcing real network connectors ([09e677c](https://github.com/AIssoufi/fanal/commit/09e677cb40ab247474989bcb37f539c0bda32e8a)), closes [#273](https://github.com/AIssoufi/fanal/issues/273)
* remove the copies of the mockups ([53ae788](https://github.com/AIssoufi/fanal/commit/53ae788333107028d9d7412b879f2a1455f4ffbb)), closes [#248](https://github.com/AIssoufi/fanal/issues/248)

## [0.3.0](https://github.com/AIssoufi/fanal/compare/api-v0.2.0...api-v0.3.0) (2026-12-22)


### Features

* **api:** move a post to another date in one operation ([3294389](https://github.com/AIssoufi/fanal/commit/3294389daee613e13bf30fbe4f7b28a68d6fea66)), closes [#208](https://github.com/AIssoufi/fanal/issues/208)

## [0.2.0](https://github.com/AIssoufi/fanal/compare/api-v0.1.0...api-v0.2.0) (2026-12-16)


### Features

* **api:** add a command that empties the database of the journeys ([2494aec](https://github.com/AIssoufi/fanal/commit/2494aec8978b883bc2071f3661b7b717f70ecdf8))
* **api:** add the editor routes of the posts and accounts ([0b2684d](https://github.com/AIssoufi/fanal/commit/0b2684d25b74930dc45af71b0fe7fa2651d7c87c))
* **api:** add the post state machine and the vocabulary of the domain ([7072ab7](https://github.com/AIssoufi/fanal/commit/7072ab7dfd02e8351fb7fab9d5154a9dc26fd45b))
* **api:** add the routes of the posts ([13f4d80](https://github.com/AIssoufi/fanal/commit/13f4d80e6968c131efae9b38f06c70224acd9299))
* **api:** add the team members and invitations routes ([1cd574e](https://github.com/AIssoufi/fanal/commit/1cd574e3dd9ae48c86e4c48ed80713123cbdc8e9))
* **api:** add the text limits of the networks ([29a299b](https://github.com/AIssoufi/fanal/commit/29a299b32e6133c9f230f370a69464fa2d46c899))
* **api:** add the title of posts ([0306b7b](https://github.com/AIssoufi/fanal/commit/0306b7bd6c4c748d73c8d426c0c6abeed4d71ccc))
* **api:** add the use cases of the posts ([a0d8ccb](https://github.com/AIssoufi/fanal/commit/a0d8ccb908f6fe6557205012dedb0c0990ad1b69))
* **api:** ask an admin for the editor role ([f2b2241](https://github.com/AIssoufi/fanal/commit/f2b224117980f04fd43ff220a8eda1f59399950b))
* **api:** cancel the last decision on a post ([2ab4286](https://github.com/AIssoufi/fanal/commit/2ab4286cd615e36d1c6100d8cd036c36a9f9badf))
* **api:** change and disconnect a social account ([61f25b1](https://github.com/AIssoufi/fanal/commit/61f25b1f9b9ee638f9525dac5db7d157886de9e2))
* **api:** collect the daily figures of the published posts ([5d08119](https://github.com/AIssoufi/fanal/commit/5d08119c6abb1ce8402405b1650754b84db36968))
* **api:** connect a social account with OAuth and PKCE ([de927bd](https://github.com/AIssoufi/fanal/commit/de927bd51e23d3e82fb0bd6d530ba6954b026c20))
* **api:** count the tries of each target of a post ([8ca67d9](https://github.com/AIssoufi/fanal/commit/8ca67d9cdf925a7deff92dde9f275daf84920ee2))
* **api:** create the tables with SQLAlchemy models and a first Alembic migration ([8ff6a09](https://github.com/AIssoufi/fanal/commit/8ff6a097f9ceed3a1ae55eaeb4cdb2d3004653ed))
* **api:** deliver the e-mails through Resend, never to the demo ([eec6815](https://github.com/AIssoufi/fanal/commit/eec6815c715472155d12ad59c235caf8711204d6))
* **api:** dispatch the due jobs and publish targets through the Simulator ([d3f668a](https://github.com/AIssoufi/fanal/commit/d3f668ac0c03361699290fda5e6774a22b96f767))
* **api:** expire social accounts at the end of their token ([155c0db](https://github.com/AIssoufi/fanal/commit/155c0db8766cf3afd91d460ee2edb71b9b27bd43))
* **api:** export the OpenAPI document ([1e8b89e](https://github.com/AIssoufi/fanal/commit/1e8b89e59152c86ae68a3c5f399fef130639ad1e))
* **api:** expose Retry-After to the web app ([eb985ca](https://github.com/AIssoufi/fanal/commit/eb985ca7fe275240efd3f9ad304737767bce315b))
* **api:** follow the narrow drawings of the e-mails and bind their punctuation ([c04584d](https://github.com/AIssoufi/fanal/commit/c04584d157548a158e281f11808c7823964046b2))
* **api:** give each social account its activity of the month ([5edd92d](https://github.com/AIssoufi/fanal/commit/5edd92d01e170839fd194a1c383f562c726632e5))
* **api:** lay the e-mails out in tables with the values of the tokens ([bf8ed6c](https://github.com/AIssoufi/fanal/commit/bf8ed6c25c4178ccaa3df4e088b9c614d25cdb5e))
* **api:** let an account without a password choose one from its profile ([25bba87](https://github.com/AIssoufi/fanal/commit/25bba87e6abdd472b5d8de019ed61ba20d990ef3)), closes [#148](https://github.com/AIssoufi/fanal/issues/148)
* **api:** let Cloud Scheduler run the dispatcher through POST /internal/dispatch ([79d78cc](https://github.com/AIssoufi/fanal/commit/79d78cccc18cdbfe10f7326951c655707314633f))
* **api:** list the hashtags that the team uses ([01a7334](https://github.com/AIssoufi/fanal/commit/01a7334aa0701b9ac5b3e1695451a796eaf24e98))
* **api:** list the posts of a period for the calendar ([9beb3c6](https://github.com/AIssoufi/fanal/commit/9beb3c68d287778af4370d6d7d82eaf4206c8204))
* **api:** name the network of a too long text and of a refusal ([87e7635](https://github.com/AIssoufi/fanal/commit/87e7635fe0772b0f255d61dd17a185cd07239837))
* **api:** open a session of the shared demo account ([1d249c7](https://github.com/AIssoufi/fanal/commit/1d249c74e8175d1374a2f605dc2c8f36a0d02778))
* **api:** preview the seven e-mails as pages and MIME messages ([63b7a90](https://github.com/AIssoufi/fanal/commit/63b7a90edd7f01c999530f2bd663c8f50dc1efed))
* **api:** queue a publish_target job per target of a scheduled post ([890ccbe](https://github.com/AIssoufi/fanal/commit/890ccbec4031ba52eddeedbc99686400c1c94dc3))
* **api:** read the settings, track errors with Sentry, allow the web origin ([b139d88](https://github.com/AIssoufi/fanal/commit/b139d88d2b086b844ac63f0529e81fb7f186855a))
* **api:** read the statistics of the workspace over a period ([9583cd0](https://github.com/AIssoufi/fanal/commit/9583cd01fcbbb9a0b53d28b83637166b1463935c))
* **api:** reset a forgotten password and edit the profile ([a21442f](https://github.com/AIssoufi/fanal/commit/a21442feeed6c19c07b16befbe61059c25c16411))
* **api:** reset the demo workspace each night ([eca4dbd](https://github.com/AIssoufi/fanal/commit/eca4dbdd39dcc0dd123bf2fbc31a2ff6af8baeb5))
* **api:** schedule a daily post again once published ([3e1403f](https://github.com/AIssoufi/fanal/commit/3e1403fba0fa281d49a14d83e781e0d49c9865eb))
* **api:** seed the demo workspace of Maison Lumen ([b647f4b](https://github.com/AIssoufi/fanal/commit/b647f4b6c18338ca6b54efcac21fef8513545f0b))
* **api:** show media of the library in a post ([bec79d0](https://github.com/AIssoufi/fanal/commit/bec79d0e47aa5737dfd9bbab97e91f4ca0b7b528))
* **api:** sign in with Google ([2beb43b](https://github.com/AIssoufi/fanal/commit/2beb43bd58c06f658087ebd46414e3485dc54dc8))
* **api:** sign the account of an expired session in again with Google ([97e5b1c](https://github.com/AIssoufi/fanal/commit/97e5b1c5bfed7339d1909765041e1d0801e7cc71)), closes [#147](https://github.com/AIssoufi/fanal/issues/147)
* **api:** sign up with Google an address without an account ([8e4930c](https://github.com/AIssoufi/fanal/commit/8e4930c36373b3cda430cd081e4a5e9fefa01cec)), closes [#135](https://github.com/AIssoufi/fanal/issues/135)
* **api:** sign users up and in with rotating refresh tokens ([854258b](https://github.com/AIssoufi/fanal/commit/854258baefe4509bee53d4c600c4d2d0840a8b0d))
* **api:** start the Google sign-in with a POST ([a312edd](https://github.com/AIssoufi/fanal/commit/a312edd9e2e7877624cebdd433e8ea9da04f1691))
* **api:** store the media files on R2 online ([250c3e8](https://github.com/AIssoufi/fanal/commit/250c3e89452e22faa3317e04991b72c6c1a83778))
* **api:** store the posts in Postgres ([d252b31](https://github.com/AIssoufi/fanal/commit/d252b318f859faec740d876e75641a044d8d3500))
* **api:** submit, approve and send back the posts of reviewed editors ([9f77f81](https://github.com/AIssoufi/fanal/commit/9f77f81ebfe462e330f2762a184cab56268e5d1f))
* **api:** take an optional comment with an approval ([8248aff](https://github.com/AIssoufi/fanal/commit/8248aff0166411847770dbb893dbf961052baf40))
* **api:** tell the review and the end of an invitation ([ea24890](https://github.com/AIssoufi/fanal/commit/ea24890934943c36c271acc0e9a0fba61e845fbc))
* **api:** tell whether a session belongs to the demo visitor ([78ddc15](https://github.com/AIssoufi/fanal/commit/78ddc15736cd59b6170d3d6ee3cabdd83fd82e22))
* **api:** tell whether the caller may cancel the last decision ([2629b43](https://github.com/AIssoufi/fanal/commit/2629b43ce9b3b3ece7e13f48043db7485f592ddd))
* **api:** unschedule and retry posts, and e-mail the author of a failed one ([bdec3db](https://github.com/AIssoufi/fanal/commit/bdec3dbbde00deef1bfd3278ef8912ffb3e521c8))
* **api:** upload media through signed addresses ([4a83e19](https://github.com/AIssoufi/fanal/commit/4a83e19c5620f73afa6c99f4e3603ef22c75344c))
* **api:** wake the dispatcher through Cloud Tasks at the time of each job ([b483a2f](https://github.com/AIssoufi/fanal/commit/b483a2fd053976bc973ad8d46b2a0680cf5818c2))
* **api:** write each e-mail from its blocks, in plain text and HTML ([12e8725](https://github.com/AIssoufi/fanal/commit/12e872506bb7ea6fbf34a646bb9a0f3e3ff5961a))
* **api:** write the logs as JSON lines for Cloud Logging ([a1aa6d9](https://github.com/AIssoufi/fanal/commit/a1aa6d970025dcbca0c88cc8470b3f6bcf67c5e2))
* **api:** write the thread of a post ([d312bf8](https://github.com/AIssoufi/fanal/commit/d312bf85149f1bfca7a5f05d0c8082383e9bd418))
* ask a review of the editors' posts on an account that requires one ([3320096](https://github.com/AIssoufi/fanal/commit/33200964eb7f7dd2e5447821c5c9597cf0e8a7bf))
* search the accounts to mention from the toolbar of the text ([2bf2b15](https://github.com/AIssoufi/fanal/commit/2bf2b15c9663179d4086241d765e071d5199ac52))
* sign the posts with the signature of each account ([f568e56](https://github.com/AIssoufi/fanal/commit/f568e56b66dbc113d6bf1ced588add65aecfcb57))


### Bug Fixes

* **api:** drop « Fanal réessaie » from the last refusal of the Simulator ([c72cdd0](https://github.com/AIssoufi/fanal/commit/c72cdd0f48ee523604fa49e40b3d342227c118c1))
* **api:** replace openapi.json only once the export succeeded ([f07cb1c](https://github.com/AIssoufi/fanal/commit/f07cb1cdcd65dc18de3b6c9a6fa6845dc89747aa))
* **api:** space the plain text of the e-mails as the mockup does ([0b6fbad](https://github.com/AIssoufi/fanal/commit/0b6fbad1790c12ac1856ff82b26278d5cc423946))
* **api:** write the whole numbers of the OpenAPI document as JavaScript does ([91dbd1f](https://github.com/AIssoufi/fanal/commit/91dbd1f721e9bf94916255603225c9841c9a0725))


### Documentation

* **adr:** wake the dispatcher at the time of each job ([64fbc18](https://github.com/AIssoufi/fanal/commit/64fbc1857e9ba3c81c7a5d296d124761640f7ce2))
* describe the database and its migrations, split T06 into three steps ([3eaf322](https://github.com/AIssoufi/fanal/commit/3eaf322ace51aad171002111fe4b836304cfb5d2))
* describe the tries of the targets and split out T13f ([ee56ead](https://github.com/AIssoufi/fanal/commit/ee56eadf13f589b63fe624844ed529a14f8d7c5e))
* describe the unscheduling and move the failure screen to T13e ([38fda69](https://github.com/AIssoufi/fanal/commit/38fda6949c9c06f2aa77fd0f2d6d728ef0fed744))
