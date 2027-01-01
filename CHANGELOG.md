# Changelog

<!-- version list -->

## v0.34.1 (2027-01-01)

### Bug Fixes

- **deps**: Override @grpc/grpc-js to 1.14.6
  ([`be986fa`](https://github.com/mzworthington/gpio-build-monitor/commit/be986fa2c53cb4148826a57d4f4d2e1625f7dd3b))

### Chores

- **deps**: Bump @pulumi/pulumi
  ([#118](https://github.com/mzworthington/gpio-build-monitor/pull/118),
  [`3476cf9`](https://github.com/mzworthington/gpio-build-monitor/commit/3476cf94f443b971cb3303bee043a765bdda33c6))

- **deps**: Bump agents ([#120](https://github.com/mzworthington/gpio-build-monitor/pull/120),
  [`d4beaa8`](https://github.com/mzworthington/gpio-build-monitor/commit/d4beaa85d06720bc19eb4fa1ed84f3f40c7585c3))

- **deps**: Update typer requirement from >=0.29.4 to >=0.29.5
  ([#117](https://github.com/mzworthington/gpio-build-monitor/pull/117),
  [`4066924`](https://github.com/mzworthington/gpio-build-monitor/commit/4066924950df0811cd7bf16c71cdbec8e056facc))

- **deps-dev**: Bump the npm-dev-minor-patch group across 1 directory with 2 updates
  ([#121](https://github.com/mzworthington/gpio-build-monitor/pull/121),
  [`69efe71`](https://github.com/mzworthington/gpio-build-monitor/commit/69efe71e0ebc1bfa3068bb0b3c9307dfb06a2e5d))

- **deps-dev**: Bump the npm-dev-minor-patch group across 1 directory with 3 updates
  ([#116](https://github.com/mzworthington/gpio-build-monitor/pull/116),
  [`540af11`](https://github.com/mzworthington/gpio-build-monitor/commit/540af11e54b9c2480d61db513a93c61ac04e1e11))

### Continuous Integration

- Move Dependabot eligibility into a tested script
  ([`3653bb7`](https://github.com/mzworthington/gpio-build-monitor/commit/3653bb7f67722f575be2a1936db06db049e7702b))


## v0.34.0 (2026-12-21)

### Chores

- Ignore backup files
  ([`e2738e0`](https://github.com/mzworthington/gpio-build-monitor/commit/e2738e0c7e1f50e3da59b5f2485cf1d97de2f8b8))

- Wk mcp update
  ([`62ecb39`](https://github.com/mzworthington/gpio-build-monitor/commit/62ecb39504332e3943fe753f7927b5a199877dc2))

- **deps**: Bump the npm-prod-minor-patch group
  ([#115](https://github.com/mzworthington/gpio-build-monitor/pull/115),
  [`ce2f385`](https://github.com/mzworthington/gpio-build-monitor/commit/ce2f385665b3b89bff9520dd02a34be618db3533))

- **deps-dev**: Update ruff requirement from >=0.17.7 to >=0.17.8
  ([#113](https://github.com/mzworthington/gpio-build-monitor/pull/113),
  [`89ec293`](https://github.com/mzworthington/gpio-build-monitor/commit/89ec2932d1855808413205fe80d5fe9b7adc76b9))

### Features

- **loops**: Track quality-loop DSL and ignore session state
  ([`6dac7f5`](https://github.com/mzworthington/gpio-build-monitor/commit/6dac7f57cdfd5121708bacdd2d744897b06d641b))

- **monitor**: Keep SHA-pin findings out of review
  ([#112](https://github.com/mzworthington/gpio-build-monitor/pull/112),
  [`5345fb8`](https://github.com/mzworthington/gpio-build-monitor/commit/5345fb8fd545be97714c7148dc54888a02636aea))


## v0.33.1 (2026-12-20)

### Bug Fixes

- **deps**: Pin vite past the network-exposed dev server RCE
  ([`883f9e5`](https://github.com/mzworthington/gpio-build-monitor/commit/883f9e5f25f47fe1df52471923f789efd40b449f))

### Chores

- **deps**: Bump the npm-minor-patch group
  ([#110](https://github.com/mzworthington/gpio-build-monitor/pull/110),
  [`b5ac486`](https://github.com/mzworthington/gpio-build-monitor/commit/b5ac48673e4ef051955be2c38171a6d2a1d431f6))

- **deps**: Bump the npm-minor-patch group
  ([#109](https://github.com/mzworthington/gpio-build-monitor/pull/109),
  [`ef08c92`](https://github.com/mzworthington/gpio-build-monitor/commit/ef08c9260f672bfe13645a51f50aa589307ffbcd))

- **deps**: Update pyyaml requirement from <7,>=6.0.4 to >=6.0.5,<7
  ([#107](https://github.com/mzworthington/gpio-build-monitor/pull/107),
  [`5e5a934`](https://github.com/mzworthington/gpio-build-monitor/commit/5e5a934a98970292eca4e2ab654a53c7eb652c4c))

- **deps**: Update typer requirement from >=0.29.3 to >=0.29.4
  ([#106](https://github.com/mzworthington/gpio-build-monitor/pull/106),
  [`47789a1`](https://github.com/mzworthington/gpio-build-monitor/commit/47789a1ad966a1d4fd9352dde99a402b0bed1849))

- **deps-dev**: Bump @cloudflare/workers-types
  ([#111](https://github.com/mzworthington/gpio-build-monitor/pull/111),
  [`ff5a858`](https://github.com/mzworthington/gpio-build-monitor/commit/ff5a8585f809023a048f4ac39a601ba517fc9f9a))

- **deps-dev**: Update ruff requirement from >=0.17.6 to >=0.17.7
  ([#108](https://github.com/mzworthington/gpio-build-monitor/pull/108),
  [`568b5c8`](https://github.com/mzworthington/gpio-build-monitor/commit/568b5c85e01376e53008e17af6cd3b7810f4670a))

### Continuous Integration

- Auto-merge Dependabot development dependency PRs
  ([`0708d02`](https://github.com/mzworthington/gpio-build-monitor/commit/0708d0251de19fb0655f0e5ef1f6ad48cf636e59))


## v0.33.0 (2026-12-19)

### Bug Fixes

- **agents**: Keep the handshake to project notes
  ([`26bd12f`](https://github.com/mzworthington/gpio-build-monitor/commit/26bd12f0269c65ea4e79b01f2364c21d0f6f8dfe))

- **menu-bar**: Show yellow status for repos with in-progress workflows
  ([`49cc85c`](https://github.com/mzworthington/gpio-build-monitor/commit/49cc85ca4f3ec327f1142c9229ebef9402c02451))

- **web**: Revalidate monitor.js to prevent stale Alpine bundle mismatches
  ([`132e20a`](https://github.com/mzworthington/gpio-build-monitor/commit/132e20a4b343fb4b1a095f64f80fd900ad115dec))

### Chores

- **deps**: Bump the npm-minor-patch group
  ([#105](https://github.com/mzworthington/gpio-build-monitor/pull/105),
  [`dbf189b`](https://github.com/mzworthington/gpio-build-monitor/commit/dbf189b793ed7aecbc5957207130c4e3c784d6bf))

- **deps**: Bump the npm-minor-patch group
  ([#104](https://github.com/mzworthington/gpio-build-monitor/pull/104),
  [`0875b07`](https://github.com/mzworthington/gpio-build-monitor/commit/0875b0795b53f1616c35ac5b0de693dffb12aac0))

### Continuous Integration

- **hooks**: Check conventional subject before the slow pre-commit gate
  ([`1c6bac4`](https://github.com/mzworthington/gpio-build-monitor/commit/1c6bac4396d5446d9ca2ceeac6130d68120be814))

### Features

- Ticker rename
  ([`5fb188e`](https://github.com/mzworthington/gpio-build-monitor/commit/5fb188ee4ca772b94745686a3a7621918267c1bb))

- Ticker rename
  ([`bee0660`](https://github.com/mzworthington/gpio-build-monitor/commit/bee0660d89243cd75648a0204315e5efda0dfdc2))

- Ticker rename
  ([`f0d51f3`](https://github.com/mzworthington/gpio-build-monitor/commit/f0d51f3250aee829ceb0f09fce835164febf4c5b))

- Ticker rename
  ([`043c14f`](https://github.com/mzworthington/gpio-build-monitor/commit/043c14fa7d2dbe4667096510702b0c8a7e50e0ca))


## v0.32.2 (2026-12-06)

### Bug Fixes

- **deps**: Bump filelock to >=4.3.3 to resolve Dependabot alerts
  ([`ae5d3be`](https://github.com/mzworthington/gpio-build-monitor/commit/ae5d3bea1c0c6622e764c71ea8de180448ee248d))

### Chores

- Remove duplicate script
  ([`63dd6f1`](https://github.com/mzworthington/gpio-build-monitor/commit/63dd6f18c2bdfa2bdad2a8ade806ff63da9bb9cf))

- **deps**: Update typer requirement from >=0.29.2 to >=0.29.3
  ([#101](https://github.com/mzworthington/gpio-build-monitor/pull/101),
  [`a94c6e5`](https://github.com/mzworthington/gpio-build-monitor/commit/a94c6e5e25afd308c07473d37d0c4b111ab73425))


## v0.32.1 (2026-12-05)

### Bug Fixes

- **deps**: Bump filelock to >=4.3.3 to resolve Dependabot alerts
  ([`059bac3`](https://github.com/mzworthington/gpio-build-monitor/commit/059bac346a31f552169d35bebf410f67d122b705))

### Continuous Integration

- **webhooks**: Deploy GITHUB_WEBHOOK_SECRET and add sync script
  ([`4e0a4e7`](https://github.com/mzworthington/gpio-build-monitor/commit/4e0a4e7dbc6659d279792e566dcaac1df4dcc595))


## v0.32.0 (2026-12-03)

### Features

- Add yusur to pipeline
  ([`53ef1b2`](https://github.com/mzworthington/gpio-build-monitor/commit/53ef1b2f58e4ee8beb8c828d761fee96d7da8e56))


## v0.31.0 (2026-12-03)

### Features

- Bundle vulnerbilities across repos
  ([`14f621a`](https://github.com/mzworthington/gpio-build-monitor/commit/14f621a5130c979a6030baacb6a8b57b30a09d49))

- Update code monitor label
  ([`f583f92`](https://github.com/mzworthington/gpio-build-monitor/commit/f583f9227aeee7fb53262b1af98bed294f819ab5))


## v0.30.1 (2026-12-03)

### Bug Fixes

- **build-status**: Omit detail line when site is not configured
  ([`81f285d`](https://github.com/mzworthington/gpio-build-monitor/commit/81f285db8b45a41f3628e96d88e6d53c64c991ca))


## v0.30.0 (2026-12-03)

### Bug Fixes

- **deps**: Bump cross-spawn to 7.1.2 for GHSA-ghv9-86vm-4v8m
  ([#99](https://github.com/mzworthington/gpio-build-monitor/pull/99),
  [`34b15f1`](https://github.com/mzworthington/gpio-build-monitor/commit/34b15f1176df061718603a7667f9133c884e14ad))

### Features

- Add labels to payloads
  ([`f872321`](https://github.com/mzworthington/gpio-build-monitor/commit/f872321be5498c544af7be51bae9da34f13c3b12))


## v0.29.1 (2026-12-01)

### Bug Fixes

- **monitor**: Sync MONITOR_CONFIG without hub aiohttp import
  ([`dece54c`](https://github.com/mzworthington/gpio-build-monitor/commit/dece54c096310e3ff1bae21cd7c2974c1fa95725))


## v0.29.0 (2026-12-01)

### Bug Fixes

- Let the personal site read the public status snapshot
  ([#98](https://github.com/mzworthington/gpio-build-monitor/pull/98),
  [`d8fc41b`](https://github.com/mzworthington/gpio-build-monitor/commit/d8fc41b1aba81f83b41a1d3bea28b365c40f651c))

### Features

- **monitor**: Enhance repo handling with location hash and update test commands
  ([`f3b38ab`](https://github.com/mzworthington/gpio-build-monitor/commit/f3b38abfa8322332d9d1d98d38c13fd0dd5b4597))

- **monitor**: Track integrations.yaml and sync MONITOR_CONFIG on deploy
  ([`f8ca77a`](https://github.com/mzworthington/gpio-build-monitor/commit/f8ca77ade979030896a4d376103553a8421adfe8))


## v0.28.1 (2026-11-29)

### Bug Fixes

- **test**: Match sonarcloud requests by hostname
  ([`176643f`](https://github.com/mzworthington/gpio-build-monitor/commit/176643f2ad6b64b78caa972772de190bd80ded61))


## v0.28.0 (2026-11-29)

### Chores

- **deps**: Bump the npm-minor-patch group
  ([`8478de0`](https://github.com/mzworthington/gpio-build-monitor/commit/8478de0018e7c611ec2238a83f13c6bde0d29a77))

- **deps**: Bump the npm-minor-patch group
  ([`e6718fa`](https://github.com/mzworthington/gpio-build-monitor/commit/e6718fa28bb56b6cf68330a66781e4d28174b5d1))

- **deps**: Update pyyaml requirement from <7,>=6.0.3 to >=6.0.4,<7
  ([`4d24335`](https://github.com/mzworthington/gpio-build-monitor/commit/4d24335db25cb1937ac76fc71df534e037066f53))

### Features

- **monitor**: Attach SonarCloud issues on the hub and the Worker
  ([`3d43891`](https://github.com/mzworthington/gpio-build-monitor/commit/3d438913dc0b8231c56cea7e55ea50fedf5d8105))


## v0.27.6 (2026-11-28)

### Bug Fixes

- Skip the hosting hook when CI has no edge-dns checkout
  ([`637ab73`](https://github.com/mzworthington/gpio-build-monitor/commit/637ab737c7449f17247afef857c7b96a71e94591))

### Chores

- **deps-dev**: Update ruff requirement from >=0.17.4 to >=0.17.6
  ([`47bb0c3`](https://github.com/mzworthington/gpio-build-monitor/commit/47bb0c3d51501f4cddb1414ed072882a6bbe8ff5))

### Documentation

- Add interfaces to docs
  ([`d3049cf`](https://github.com/mzworthington/gpio-build-monitor/commit/d3049cf5d66a3d87f775e03cc2b0357499663599))

- Point hosting bootstrap comments at the shared command
  ([`77b6692`](https://github.com/mzworthington/gpio-build-monitor/commit/77b6692aa0e44fd550d40fd39860ba05b2b9a0dc))

### Refactoring

- Call setup-cloudflare-hosting on PATH
  ([`602ed6b`](https://github.com/mzworthington/gpio-build-monitor/commit/602ed6bb9e45422b1dd35c02494c3a8b9869154a))

- Keep the Pages project name in hosting.yaml
  ([`a797e87`](https://github.com/mzworthington/gpio-build-monitor/commit/a797e8720f514c939862332e33ca6b57ffb5bd9e))

### Testing

- Expect hosting bootstrap from edge-dns
  ([`e21786a`](https://github.com/mzworthington/gpio-build-monitor/commit/e21786af5771d174e903de72c79d4c4c0cfcf33e))


## v0.27.5 (2026-11-28)

### Bug Fixes

- Read the Cloudflare account id from hosting.yaml (MZW-195)
  ([`4eac39b`](https://github.com/mzworthington/gpio-build-monitor/commit/4eac39b336fde2b827996dba0fdc44bb5ce5c966))

### Chores

- **deps**: Bump the npm-minor-patch group
  ([`6e45629`](https://github.com/mzworthington/gpio-build-monitor/commit/6e45629d59b53a0573700325c684f450f6949917))

- **deps**: Update typer requirement from >=0.29.1 to >=0.29.2
  ([`8738525`](https://github.com/mzworthington/gpio-build-monitor/commit/8738525b16515c00a40188f8ec5057506d987203))


## v0.27.4 (2026-11-27)

### Bug Fixes

- Commit Cloudflare account and zone ids (MZW-195)
  ([`5e61923`](https://github.com/mzworthington/gpio-build-monitor/commit/5e6192331ee69553165164c51c17e4a5a8fe586a))

### Chores

- **deps**: Bump the npm-minor-patch group
  ([`efd4e51`](https://github.com/mzworthington/gpio-build-monitor/commit/efd4e51bdb7cd61e460aa84bae8ed506a626cd69))

- **deps**: Update typer requirement from >=0.27.3 to >=0.29.1
  ([`7625314`](https://github.com/mzworthington/gpio-build-monitor/commit/762531448cde42f5118d0bc59fd69f3acea7f318))

- **deps-dev**: Bump the npm-minor-patch group
  ([`dc59f07`](https://github.com/mzworthington/gpio-build-monitor/commit/dc59f0700c5330ac61ed74f0c23167b1b4cb9613))

- **deps-dev**: Bump the npm-minor-patch group
  ([`c3a125b`](https://github.com/mzworthington/gpio-build-monitor/commit/c3a125b514d25c0464699d917cc0b6172a4665a4))

- **deps-dev**: Update pytest-asyncio requirement
  ([`efa2aa0`](https://github.com/mzworthington/gpio-build-monitor/commit/efa2aa09c55ae045bb043cb1c3c3fe207c927ba2))

- **deps-dev**: Update ruff requirement from >=0.17.3 to >=0.17.4
  ([`89bc948`](https://github.com/mzworthington/gpio-build-monitor/commit/89bc948e4051664da207b285be2601c749578870))


## v0.27.3 (2026-11-08)

### Bug Fixes

- **deps**: Pin minimatch 11.0.5 past the globparts advisory
  ([`9640321`](https://github.com/mzworthington/gpio-build-monitor/commit/964032117dae3a2b2b294feded12f9dc4a2c5b30))

### Chores

- **deps**: Bump @pulumi/pulumi
  ([`b961b3e`](https://github.com/mzworthington/gpio-build-monitor/commit/b961b3e2f8f3ea4e66b0adb0b636c977e924785b))

- **deps**: Bump the npm-minor-patch group
  ([`f110422`](https://github.com/mzworthington/gpio-build-monitor/commit/f1104223d61c8c087d774247d48b8e3caf9606f3))

- **deps-dev**: Update pytest-asyncio requirement
  ([`a7959dc`](https://github.com/mzworthington/gpio-build-monitor/commit/a7959dcfb2f2490b7f1a6bd5b8759352a7178e19))

### Continuous Integration

- **codeql**: Add timeout-minutes; use autobuild for c-cpp
  ([#85](https://github.com/mzworthington/gpio-build-monitor/pull/85),
  [`0a8b6ba`](https://github.com/mzworthington/gpio-build-monitor/commit/0a8b6ba088b9b214a3960cc31aa2c8a51180204a))

- **codeql**: Keep c-cpp on build-mode none
  ([#85](https://github.com/mzworthington/gpio-build-monitor/pull/85),
  [`0a8b6ba`](https://github.com/mzworthington/gpio-build-monitor/commit/0a8b6ba088b9b214a3960cc31aa2c8a51180204a))


## v0.27.2 (2026-11-05)

### Bug Fixes

- **deps**: Pin glob 14.0.3 past the abort-walk advisory
  ([`ec74c4a`](https://github.com/mzworthington/gpio-build-monitor/commit/ec74c4af7c85cc3583a029366a0b1ace1ba3a531))

- **web**: Collapse open reviews so repos lead the page
  ([`af9a9ec`](https://github.com/mzworthington/gpio-build-monitor/commit/af9a9ec7605d6c67f11202e9d582a65667489aef))

### Chores

- **deps**: Bump the npm-minor-patch group
  ([`77fbede`](https://github.com/mzworthington/gpio-build-monitor/commit/77fbede066e8b0360c09ddca5289126b223b1705))

- **deps**: Bump the npm-minor-patch group
  ([`9e243b8`](https://github.com/mzworthington/gpio-build-monitor/commit/9e243b8dd33ef5c8d8ca23074d805a28227f4954))

- **deps**: Bump the npm-minor-patch group
  ([`5f360fa`](https://github.com/mzworthington/gpio-build-monitor/commit/5f360fa827ba7394f2de384001292d8d2faa4fbe))

- **deps**: Bump the npm-minor-patch group
  ([`d68acae`](https://github.com/mzworthington/gpio-build-monitor/commit/d68acae99d9c278b68947ed84aacc92eeee33661))

- **deps-dev**: Update pre-commit requirement from >=4.6.2 to >=4.7.0
  ([`4daed79`](https://github.com/mzworthington/gpio-build-monitor/commit/4daed79ed09af71bb7e08a6518886426e970a21b))

- **deps-dev**: Update pytest requirement from >=9.1.1 to >=9.2.0
  ([`95e14a2`](https://github.com/mzworthington/gpio-build-monitor/commit/95e14a2114abced303d39b3e41b948b2af798c84))

- **deps-dev**: Update pytest-asyncio requirement
  ([`96e62a0`](https://github.com/mzworthington/gpio-build-monitor/commit/96e62a0b302d1345192f21918ca59aaf8984eea8))

- **deps-dev**: Update ruff requirement from >=0.17.0 to >=0.17.1
  ([`d37c40a`](https://github.com/mzworthington/gpio-build-monitor/commit/d37c40a2ded915225edc1489ab9253a1b6271e23))

- **deps-dev**: Update ruff requirement from >=0.17.1 to >=0.17.3
  ([`2f27d7b`](https://github.com/mzworthington/gpio-build-monitor/commit/2f27d7b9c79c2d211774422e14796224b026d5a2))

- **deps-dev**: Update setuptools requirement from >=84.0.0 to >=84.2.1
  ([`0360f4d`](https://github.com/mzworthington/gpio-build-monitor/commit/0360f4dbbfd5f775a03b7b51d10f05b914a6b301))


## v0.27.1 (2026-10-24)

### Bug Fixes

- **deps**: Bump vite past launch-editor advisories
  ([`83bef2a`](https://github.com/mzworthington/gpio-build-monitor/commit/83bef2a62d14f1d1611e2159d7d5b08f8d503595))

- **deps**: Pin Node and Python packages past open advisories
  ([`bd225e6`](https://github.com/mzworthington/gpio-build-monitor/commit/bd225e66a19cbf1e70ecbf13eb75c6492efeece2))

- **web**: Deny the core-js-pure postinstall script
  ([`ea15416`](https://github.com/mzworthington/gpio-build-monitor/commit/ea15416ed316af3439e563d77516be4a35eaaac4))

### Chores

- **deps**: Bump the uv group across 1 directory with 3 updates
  ([`473a4b1`](https://github.com/mzworthington/gpio-build-monitor/commit/473a4b161b178f38a0ffaf6b11945c8810b77af6))


## v0.27.0 (2026-10-18)

### Chores

- **deps**: Bump the npm-minor-patch group
  ([`865609d`](https://github.com/mzworthington/gpio-build-monitor/commit/865609d84f6bfc8a57a946dd058631076f59aa4f))

### Documentation

- Highlight agent access to build status
  ([`3814ebe`](https://github.com/mzworthington/gpio-build-monitor/commit/3814ebe1751e90e3f9f13f9f6eba868a4aa89ded))

### Features

- **web**: Expose build status to agents over MCP
  ([`b2f30db`](https://github.com/mzworthington/gpio-build-monitor/commit/b2f30dbd738c62f3c1a7020e69bee84822f80960))


## v0.26.0 (2026-10-18)

### Chores

- **deps-dev**: Bump the npm-minor-patch group
  ([`5dadb92`](https://github.com/mzworthington/gpio-build-monitor/commit/5dadb92dd95a0db09265dd5348642e8022cdfcbb))

- **deps-dev**: Update ruff requirement from >=0.16.10 to >=0.17.0
  ([`9e792cb`](https://github.com/mzworthington/gpio-build-monitor/commit/9e792cb377fe1f71b2cf632c0f95d049d27ffbfb))

### Features

- Og grah update
  ([`eaec32d`](https://github.com/mzworthington/gpio-build-monitor/commit/eaec32dc6f6edf2b85d1cfa49a5ae538a71dd9d6))


## v0.25.9 (2026-10-17)

### Bug Fixes

- **deps**: Land open dependency updates and patched advisories
  ([`761065f`](https://github.com/mzworthington/gpio-build-monitor/commit/761065fa2809c2a4d4ade6db4b2f12de2874d972))


## v0.25.8 (2026-10-08)

### Bug Fixes

- **monitor**: Stop showing reruns and cancelled jobs as failures
  ([#59](https://github.com/mzworthington/gpio-build-monitor/pull/59),
  [`8c54f39`](https://github.com/mzworthington/gpio-build-monitor/commit/8c54f39f5193c0c86bad4900fc62b499f334a050))


## v0.25.7 (2026-10-03)

### Bug Fixes

- **web**: Ignore the floating push-controls promise at page boot
  ([`7344bff`](https://github.com/mzworthington/gpio-build-monitor/commit/7344bff08f829a98b9b9def87de00c3bb414db00))

### Refactoring

- **monitor**: Roll up CiResult and thin the GitHub poller (MZW-95)
  ([`5df947b`](https://github.com/mzworthington/gpio-build-monitor/commit/5df947b264d7962a1070e18177c229fee692e14a))


## v0.25.6 (2026-10-03)

### Bug Fixes

- **deps**: Raise transitive pins past the remaining advisories
  ([`fc06b50`](https://github.com/mzworthington/gpio-build-monitor/commit/fc06b50a390a75c37c30a686e64c255462e76684))

### Chores

- **deps**: Bump urllib3 and virtualenv in the uv lockfile
  ([`07e1820`](https://github.com/mzworthington/gpio-build-monitor/commit/07e18205603697aab4fef4d2312d375481df671d))

### Refactoring

- **snapshot**: Shape eink snapshots from aggregator builds (MZW-97)
  ([`2e85633`](https://github.com/mzworthington/gpio-build-monitor/commit/2e856337ca8d23a55eeca07debf1520cb32828b4))


## v0.25.5 (2026-10-01)

### Bug Fixes

- **deps**: Apply Dependabot bumps and patch open advisories
  ([`f84c9c2`](https://github.com/mzworthington/gpio-build-monitor/commit/f84c9c2d499a72523184d3054972a1c20721937b))

- **web**: Add Pages CORS and await StatusHub push delivery
  ([#43](https://github.com/mzworthington/gpio-build-monitor/pull/43),
  [`a6bbd3b`](https://github.com/mzworthington/gpio-build-monitor/commit/a6bbd3be4926539fcead2782890c12e461d75e93))

- **web**: Await alarm push fan-out and allow Pages CORS
  ([#43](https://github.com/mzworthington/gpio-build-monitor/pull/43),
  [`a6bbd3b`](https://github.com/mzworthington/gpio-build-monitor/commit/a6bbd3be4926539fcead2782890c12e461d75e93))

- **web**: Await StatusHub refresh push fan-out
  ([#43](https://github.com/mzworthington/gpio-build-monitor/pull/43),
  [`a6bbd3b`](https://github.com/mzworthington/gpio-build-monitor/commit/a6bbd3be4926539fcead2782890c12e461d75e93))

- **web**: Restore pages and alarm push notification delivery
  ([#43](https://github.com/mzworthington/gpio-build-monitor/pull/43),
  [`a6bbd3b`](https://github.com/mzworthington/gpio-build-monitor/commit/a6bbd3be4926539fcead2782890c12e461d75e93))

### Chores

- Sonar auto analysis
  ([`a64a99b`](https://github.com/mzworthington/gpio-build-monitor/commit/a64a99b0f1953ee18abd110f458f7317e19f4367))

### Continuous Integration

- Keep test files out of coverage reports
  ([`759d4fc`](https://github.com/mzworthington/gpio-build-monitor/commit/759d4fc5140543571778068b6841180f42d2fede))

- Publish existing pytest coverage to SonarCloud
  ([`64952ca`](https://github.com/mzworthington/gpio-build-monitor/commit/64952ca97edb2e6e618624f6fdb3dbe57e6cf298))

- Use SONARQUBE_API_TOKEN and SONARQUBE_ORG for SonarCloud
  ([`5113a69`](https://github.com/mzworthington/gpio-build-monitor/commit/5113a69429c979ae0482186b15687a3531a0bd26))


## v0.25.4 (2026-09-20)

### Bug Fixes

- Fix menu bar
  ([`c1df8a2`](https://github.com/mzworthington/gpio-build-monitor/commit/c1df8a20c800bed2c44338d8472ac2f9cc31f1d5))

- Sonar exclusions
  ([`be9b85e`](https://github.com/mzworthington/gpio-build-monitor/commit/be9b85ee7945f66adf545afd520846eb4703eb8f))

- **align-ci**: Keep the kit checkout so wk stays on PATH
  ([`b09ae86`](https://github.com/mzworthington/gpio-build-monitor/commit/b09ae8662335bddbdf376b0c4cfe5727fb78571b))

### Chores

- **deps**: Batch dependabot updates
  ([#48](https://github.com/mzworthington/gpio-build-monitor/pull/48),
  [`e9e1566`](https://github.com/mzworthington/gpio-build-monitor/commit/e9e1566afa50b8f3f3e9ca8a81d41b4df6d8ad6d))

### Continuous Integration

- Retrigger Waykit align against current kit main
  ([`fbecaa8`](https://github.com/mzworthington/gpio-build-monitor/commit/fbecaa88139b078c0de1039b34b72c25e9721623))

- Use shared python actions and local web pnpm setup
  ([`82eca12`](https://github.com/mzworthington/gpio-build-monitor/commit/82eca125c496a2dbe2ef94e5da74d61078e345e4))

### Documentation

- Render readme status badges via shields.io
  ([`56419c0`](https://github.com/mzworthington/gpio-build-monitor/commit/56419c043bcadeb7c192bfc5dde347e26cb28841))


## v0.25.3 (2026-09-15)

### Bug Fixes

- **monitor**: Add uv.lock and exclude CrossPoint from sonar
  ([`5628440`](https://github.com/mzworthington/gpio-build-monitor/commit/5628440790f4f614ce6fff1267b3013a9bddd1db))


## v0.25.2 (2026-09-15)

### Bug Fixes

- **infra**: Use bundler moduleResolution for TypeScript 6
  ([`2b9800d`](https://github.com/mzworthington/gpio-build-monitor/commit/2b9800dd7cad22f1b403bce74794fc078182dfd9))

- **monitor**: Apply gpio pin overrides when the board starts
  ([#30](https://github.com/mzworthington/gpio-build-monitor/pull/30),
  [`83baedb`](https://github.com/mzworthington/gpio-build-monitor/commit/83baedb36017a72f6d412100f57da7308830f3b6))

### Chores

- Code security improvements
  ([`e2b6d6d`](https://github.com/mzworthington/gpio-build-monitor/commit/e2b6d6dde515a3adbadc59fcd19921e5ee10754b))

- Improve dependendabot & codeQL
  ([`81222d1`](https://github.com/mzworthington/gpio-build-monitor/commit/81222d1f472180cfa70f310fed5b536d39a9fd60))

- Update .gitignore and modify tdd-guard state for pre-commit testing
  ([`37427e3`](https://github.com/mzworthington/gpio-build-monitor/commit/37427e37e65a9b64dba8c109c120870d66013123))

- Update .gitignore and modify tdd-guard state for pre-commit testing
  ([`2f68656`](https://github.com/mzworthington/gpio-build-monitor/commit/2f686569177c2b4c347ec4678e71e8536685b4ef))

### Refactoring

- Subject no longer defaulted
  ([`3b83529`](https://github.com/mzworthington/gpio-build-monitor/commit/3b83529273c37884e17e2cb5e816284921b3de1c))


## v0.25.1 (2026-09-12)

### Bug Fixes

- **web**: Keep dependabot finding rows from colliding
  ([#40](https://github.com/mzworthington/gpio-build-monitor/pull/40),
  [`5261a89`](https://github.com/mzworthington/gpio-build-monitor/commit/5261a89241a35ada5412aa9b1b5b1394af261b70))


## v0.25.0 (2026-09-12)

### Features

- **web**: Surface pull requests and security findings
  ([#38](https://github.com/mzworthington/gpio-build-monitor/pull/38),
  [`29c0fd6`](https://github.com/mzworthington/gpio-build-monitor/commit/29c0fd69ada07a94b6f7f378dea86b2a95f704bb))


## v0.24.0 (2026-09-12)

### Features

- **github**: Populate security and pull request items
  ([#37](https://github.com/mzworthington/gpio-build-monitor/pull/37),
  [`fb98f84`](https://github.com/mzworthington/gpio-build-monitor/commit/fb98f84314bc1920296d757ac2f7668538503c06))


## v0.23.0 (2026-09-12)

### Documentation

- Update to reflect refactor
  ([`43361e5`](https://github.com/mzworthington/gpio-build-monitor/commit/43361e5e328357854f2dd1957d2b81fd5b12941e))

### Features

- **github**: Expose dependabot and codeql finding counts
  ([#36](https://github.com/mzworthington/gpio-build-monitor/pull/36),
  [`07d1bb4`](https://github.com/mzworthington/gpio-build-monitor/commit/07d1bb455ebbd46633bb0b9062ea834e33bbdbfc))

### Refactoring

- **pi**: Follow hosted API for GPIO lights
  ([`d47e255`](https://github.com/mzworthington/gpio-build-monitor/commit/d47e255368c8cde3b1c87c72a0dc2685d87a044c))

- **pi**: Follow hosted API for GPIO lights
  ([`0a5c198`](https://github.com/mzworthington/gpio-build-monitor/commit/0a5c198b90bc17b02048f748efc071d77d2364dd))

- **pi**: Follow hosted API for GPIO lights
  ([`bdc8b29`](https://github.com/mzworthington/gpio-build-monitor/commit/bdc8b29ea60877b5a6bc53eca53d8d24f8e83866))

- **pi**: Follow hosted API for GPIO lights
  ([`f4afb18`](https://github.com/mzworthington/gpio-build-monitor/commit/f4afb185fbdbea5d80d48c05f03e8c752dc976b5))


## v0.22.2 (2026-09-12)

### Bug Fixes

- **web**: Serve Alpine /api on the status Worker
  ([`75b9350`](https://github.com/mzworthington/gpio-build-monitor/commit/75b935032ce5f9d866bb738b3b66ce131bcef286))

### Refactoring

- Directory cleanup
  ([`10664e1`](https://github.com/mzworthington/gpio-build-monitor/commit/10664e1c6757a2860fd10b97b0ada8ebc8e2a552))


## v0.22.1 (2026-09-12)

### Bug Fixes

- **deps**: Patch sharp and js-yaml security advisories
  ([#32](https://github.com/mzworthington/gpio-build-monitor/pull/32),
  [`9e85c52`](https://github.com/mzworthington/gpio-build-monitor/commit/9e85c525c9c53adea12b0a41f8fcaf745b641aed))

### Continuous Integration

- Bump @vitest/mocker ([#28](https://github.com/mzworthington/gpio-build-monitor/pull/28),
  [`db19e84`](https://github.com/mzworthington/gpio-build-monitor/commit/db19e84a5aedab97d5f17b59f384c2e522f14f01))


## v0.22.0 (2026-09-11)

### Bug Fixes

- **ci**: Omit Dependabot version-update runs from board status
  ([`b7572ac`](https://github.com/mzworthington/gpio-build-monitor/commit/b7572ac582364027ad1ab0995e68852bec998747))

### Features

- **github**: Implement GitHub polling delay and reset functionality
  ([`6f623f4`](https://github.com/mzworthington/gpio-build-monitor/commit/6f623f4af718e63d2f7935c425f6363f446d7f23))


## v0.21.1 (2026-09-11)

### Bug Fixes

- **monitor**: Apply GPIO pin map when the board starts (MZW-100)
  ([`f9931cf`](https://github.com/mzworthington/gpio-build-monitor/commit/f9931cfb8fbaea9a4b7ed2039cc8be1c06daf0c2))


## v0.21.0 (2026-09-11)

### Features

- **monitor**: Enhance Build Monitor with workflow support
  ([`2e5aead`](https://github.com/mzworthington/gpio-build-monitor/commit/2e5aead733f06b4fd766065fbd74b8600b4d1840))

### Refactoring

- Styling improvements
  ([`434dfe6`](https://github.com/mzworthington/gpio-build-monitor/commit/434dfe6c4188ef110b8812ec7506b9c783ffa304))


## v0.20.0 (2026-09-10)

### Features

- **monitor**: Enhance Build Monitor with workflow support
  ([`eeaf598`](https://github.com/mzworthington/gpio-build-monitor/commit/eeaf5984f0890d8e2236af5e67cc1ccc4057ab48))


## v0.19.0 (2026-09-10)

### Features

- **monitor**: Enhance Build Monitor with workflow support
  ([`f287a6d`](https://github.com/mzworthington/gpio-build-monitor/commit/f287a6dc0bad3ad8b2884ac9aeff6cd893734cec))

- **monitor**: Enhance Build Monitor with workflow support
  ([`8bfd3c6`](https://github.com/mzworthington/gpio-build-monitor/commit/8bfd3c64a867dd84b9fb7c4b40244bfc38ee99d6))


## v0.18.0 (2026-09-10)

### Features

- **monitor**: Enhance Build Monitor with workflow support
  ([`336a60e`](https://github.com/mzworthington/gpio-build-monitor/commit/336a60e63109840f904eb75edadf77c12dbcde0c))


## v0.17.0 (2026-09-10)

### Chores

- **ui**: Remove duplicate IaC import functionality
  ([`d06ed79`](https://github.com/mzworthington/gpio-build-monitor/commit/d06ed7986ab20a484d8a0c54459d85215b09ac27))

### Features

- Add repository field to BuildRow and update related tests
  ([`05287b7`](https://github.com/mzworthington/gpio-build-monitor/commit/05287b7e2d295de57cd4d4735368e2b68c886a4e))

- Add repository field to BuildRow and update related tests
  ([`4be19b6`](https://github.com/mzworthington/gpio-build-monitor/commit/4be19b657a8385036e240b3fdd5f711b3cd88069))

- Add submodule for crosspoint e-ink device
  ([`022204b`](https://github.com/mzworthington/gpio-build-monitor/commit/022204b8b2159a90df0da86dd5c6a324476e6f75))

- Eink display
  ([`199be15`](https://github.com/mzworthington/gpio-build-monitor/commit/199be157aa8f035ab4b77ea627af2de6692f7a25))

- X3
  ([`dca141e`](https://github.com/mzworthington/gpio-build-monitor/commit/dca141e14a608ed4ead2c28998bf20d9cc11f57b))

- **eink**: Add repository handling in snapshot parsing and monitoring
  ([`eebbad4`](https://github.com/mzworthington/gpio-build-monitor/commit/eebbad42331a6055768eed06ce94a8533fb31554))

- **monitor**: Implement Build Monitor activity and related patches
  ([`ddbd8df`](https://github.com/mzworthington/gpio-build-monitor/commit/ddbd8df8cc70041ef625a96364951c60c571f41f))

### Refactoring

- **monitor**: Streamline patch application and update documentation for Build Monitor
  ([`e3467dc`](https://github.com/mzworthington/gpio-build-monitor/commit/e3467dc3ebf2edd8b1e10afc1a362ca3fcd3c0f4))


## v0.16.0 (2026-09-06)

### Documentation

- Update reamde inc diagrams
  ([`8d9f1b6`](https://github.com/mzworthington/gpio-build-monitor/commit/8d9f1b6f56b7b1d43b3826c0af2fa6ad2e00bbc0))

### Features

- **monitor**: Show GitHub open pull request counts on the snapshot (MZW-90)
  ([`4dfd8cb`](https://github.com/mzworthington/gpio-build-monitor/commit/4dfd8cb7963bfc8d6fc88e4a88437ad036b4ea9e))


## v0.15.0 (2026-09-06)

### Features

- Add xteink x4 deep-sleep snapshot client
  ([#26](https://github.com/mzworthington/gpio-build-monitor/pull/26),
  [`d31b502`](https://github.com/mzworthington/gpio-build-monitor/commit/d31b502cde91e0e0b4547917c2dbcbe0f22d1046))

- Xteink X4 deep-sleep e-ink client
  ([#26](https://github.com/mzworthington/gpio-build-monitor/pull/26),
  [`d31b502`](https://github.com/mzworthington/gpio-build-monitor/commit/d31b502cde91e0e0b4547917c2dbcbe0f22d1046))

### Testing

- Add native tests for the x4 duty cycle
  ([#26](https://github.com/mzworthington/gpio-build-monitor/pull/26),
  [`d31b502`](https://github.com/mzworthington/gpio-build-monitor/commit/d31b502cde91e0e0b4547917c2dbcbe0f22d1046))


## v0.14.2 (2026-09-06)

### Bug Fixes

- Retry public GitHub Actions when the PAT is 403
  ([`48541b6`](https://github.com/mzworthington/gpio-build-monitor/commit/48541b6c1b8bba8153c032f10792ae4f8441692a))


## v0.14.1 (2026-09-06)

### Bug Fixes

- Show only active GitHub Actions workflows
  ([#15](https://github.com/mzworthington/gpio-build-monitor/pull/15),
  [`0f2abd0`](https://github.com/mzworthington/gpio-build-monitor/commit/0f2abd004b09ce62049016a6fa90d78a73a2ce70))

### Continuous Integration

- Bump the github-actions group across 1 directory with 2 updates
  ([#18](https://github.com/mzworthington/gpio-build-monitor/pull/18),
  [`bdf9758`](https://github.com/mzworthington/gpio-build-monitor/commit/bdf9758532008e28cc682051109f8dcab9b6bdb3))

### Testing

- Mock active GitHub workflows in board integration tests
  ([#15](https://github.com/mzworthington/gpio-build-monitor/pull/15),
  [`0f2abd0`](https://github.com/mzworthington/gpio-build-monitor/commit/0f2abd004b09ce62049016a6fa90d78a73a2ce70))


## v0.14.0 (2026-09-05)

### Bug Fixes

- **ci**: Retrigger Waykit align after reusable workflow landed
  ([`3c03438`](https://github.com/mzworthington/gpio-build-monitor/commit/3c034384452aa2f615f5bc3d3ce73220f3f78e3b))

### Features

- Swiftbar plugin
  ([`4c7e9aa`](https://github.com/mzworthington/gpio-build-monitor/commit/4c7e9aa7c7b55b3b6e380602a29517433b60ae2f))

- **ci**: Add Waykit align job to CI workflow
  ([`eb5a016`](https://github.com/mzworthington/gpio-build-monitor/commit/eb5a016d0296fad5b659b9686ee8615e38a9f9d6))

### Refactoring

- Clean up GPIO mock implementation
  ([`8352ea3`](https://github.com/mzworthington/gpio-build-monitor/commit/8352ea3d91bea681ed48a4753dfd98d3e8656153))

- Update macOS plugin to use SF Symbols for build status and enhance documentation
  ([`285a483`](https://github.com/mzworthington/gpio-build-monitor/commit/285a4830d7179a13569b6cf954ad95f5e425ca80))


## v0.13.0 (2026-09-03)

### Bug Fixes

- **ci**: Skip semantic-release when nothing to cut
  ([`7674a12`](https://github.com/mzworthington/gpio-build-monitor/commit/7674a12ff4d16bffc8dbc986feea415e28b36518))

### Features

- Swiftbar plugin
  ([`34190dd`](https://github.com/mzworthington/gpio-build-monitor/commit/34190dda1f323651260eaf3ac30d3341355ad4d4))


## v0.12.0 (2026-09-03)

### Chores

- Remove Web Analytics beacon injection from CI workflow
  ([`fd32908`](https://github.com/mzworthington/gpio-build-monitor/commit/fd329083e74ba094c9fcdb7230529407da109be5))

- Update .gitignore to include MCP configuration and backup files
  ([`0002a31`](https://github.com/mzworthington/gpio-build-monitor/commit/0002a317a8cec22162d27c9a50c37b6c5c6e640e))

- Update documentation for Waykit integration and clarify setup instructions
  ([`b7932d2`](https://github.com/mzworthington/gpio-build-monitor/commit/b7932d2a06b8ddb41c0e33fe773d7a30f53420ec))

- Update link in AGENTS.md to reflect Waykit repository
  ([`dc2e621`](https://github.com/mzworthington/gpio-build-monitor/commit/dc2e6219af0b19671fac09cacb1c4e7a816ccacf))

### Features

- Enhance recovery notification logic for in-progress builds
  ([`95dff6d`](https://github.com/mzworthington/gpio-build-monitor/commit/95dff6d29c7081e282595d93d9408b57cc1d5572))

- Inject Web Analytics beacon into CI workflow and update documentation
  ([`7c69169`](https://github.com/mzworthington/gpio-build-monitor/commit/7c69169092accdd44e2bb5b4c16e4f52e1432b18))

- Integrate PostHog for analytics tracking and add privacy routing
  ([`33f1cee`](https://github.com/mzworthington/gpio-build-monitor/commit/33f1cee6f33e65cf889e34329c924cdeaa0c8290))

- Reduce worker logging noise
  ([`21aecb5`](https://github.com/mzworthington/gpio-build-monitor/commit/21aecb527c627afdf11ca67d904f879bc2a6b29b))


## v0.11.0 (2026-08-12)

### Features

- Remove logo from header to give more screen realestate
  ([`698d608`](https://github.com/mzworthington/gpio-build-monitor/commit/698d6086223db98790fd21fede48266e73bc4b61))


## v0.10.3 (2026-08-11)

### Bug Fixes

- Inset dial so circular masks don't clip orbs
  ([#23](https://github.com/mzworthington/gpio-build-monitor/pull/23),
  [`c2d5ed3`](https://github.com/mzworthington/gpio-build-monitor/commit/c2d5ed340885e769eef2f4c395d37844787d583d))


## v0.10.2 (2026-08-11)

### Bug Fixes

- Make home-screen icon full-bleed like ArchLens
  ([#22](https://github.com/mzworthington/gpio-build-monitor/pull/22),
  [`ad631da`](https://github.com/mzworthington/gpio-build-monitor/commit/ad631da747c3eb843a81b653a60d512484fb8a78))


## v0.10.1 (2026-08-11)

### Bug Fixes

- Enlarge home-screen icon on a black plate
  ([#21](https://github.com/mzworthington/gpio-build-monitor/pull/21),
  [`56ce839`](https://github.com/mzworthington/gpio-build-monitor/commit/56ce839c7fae48a63981bd7198b28f5b494d98d1))


## v0.10.0 (2026-08-11)

### Features

- Notify on FAIL to PASS recovery via web push
  ([#20](https://github.com/mzworthington/gpio-build-monitor/pull/20),
  [`205afbd`](https://github.com/mzworthington/gpio-build-monitor/commit/205afbd3711f9e1600b6ee3374bd4e49a4fd97c5))


## v0.9.1 (2026-08-10)

### Refactoring

- Update SVG assets for improved visual consistency
  ([`81e7b23`](https://github.com/mzworthington/gpio-build-monitor/commit/81e7b239324267ed4af660cfc2f103e6c90d4923))

- Update SVG assets for improved visual consistency
  ([`396ca1f`](https://github.com/mzworthington/gpio-build-monitor/commit/396ca1f906779b9746f90229387eaa7e6327815d))


## v0.9.0 (2026-08-10)

### Features

- Add web push alerts for FAIL status on hosted UI
  ([#19](https://github.com/mzworthington/gpio-build-monitor/pull/19),
  [`67ebc48`](https://github.com/mzworthington/gpio-build-monitor/commit/67ebc48ce1b4a818fc4471be8bf2d01ebcadb885))


## v0.8.0 (2026-08-09)

### Documentation

- Clarify optional webhook signature verification and update instructions
  ([`3005dc9`](https://github.com/mzworthington/gpio-build-monitor/commit/3005dc98d1f257504f58d1d8e832aa74731ef0e2))

### Features

- Add author credit link to DocsShell component
  ([`f4c0d36`](https://github.com/mzworthington/gpio-build-monitor/commit/f4c0d360eb50509df7058460d61b372aba9ca6df))


## v0.7.0 (2026-08-09)

### Features

- Enhance bin/serve with WebSocket UI and HTML client support
  ([`94dbe85`](https://github.com/mzworthington/gpio-build-monitor/commit/94dbe857468ddfff7acae45ecf911af411420b5d))


## v0.6.1 (2026-08-09)

### Refactoring

- Reorganize issue and repository sections in HTML templates
  ([`b6a6def`](https://github.com/mzworthington/gpio-build-monitor/commit/b6a6def59f3ec6799a6a58ea142d08ac056abd86))


## v0.6.0 (2026-08-09)

### Chores

- Update changelog
  ([`755a47c`](https://github.com/mzworthington/gpio-build-monitor/commit/755a47c9bc1bf4fdf9a4975e0e8d26c8fa76c667))

### Features

- Improve Dependabot handling and enhance websocket fetching logic
  ([`6685245`](https://github.com/mzworthington/gpio-build-monitor/commit/6685245a24bf11361b03b9ef70e29a6697825f59))


## v0.5.3 (2026-08-08)

### Chores

- Poll CI once per minute instead of every 15 seconds
  ([#14](https://github.com/mzworthington/gpio-build-monitor/pull/14),
  [`7277c8f`](https://github.com/mzworthington/gpio-build-monitor/commit/7277c8fd93ab1c23f96265b79665a27980e6f717))

### Continuous Integration

- Deploy Cloudflare Worker when UI or worker code changes
  ([#13](https://github.com/mzworthington/gpio-build-monitor/pull/13),
  [`dafa148`](https://github.com/mzworthington/gpio-build-monitor/commit/dafa1483adf243c5ae86ea50e7e7f86c6e8dbd81))

- Deploy hosted Worker from the main CI/CD workflow
  ([#13](https://github.com/mzworthington/gpio-build-monitor/pull/13),
  [`dafa148`](https://github.com/mzworthington/gpio-build-monitor/commit/dafa1483adf243c5ae86ea50e7e7f86c6e8dbd81))

- Fold Worker deploy into the main CI/CD workflow
  ([#13](https://github.com/mzworthington/gpio-build-monitor/pull/13),
  [`dafa148`](https://github.com/mzworthington/gpio-build-monitor/commit/dafa1483adf243c5ae86ea50e7e7f86c6e8dbd81))

### Documentation

- Note deploy-worker in the CI/CD job list
  ([#13](https://github.com/mzworthington/gpio-build-monitor/pull/13),
  [`dafa148`](https://github.com/mzworthington/gpio-build-monitor/commit/dafa1483adf243c5ae86ea50e7e7f86c6e8dbd81))


## v0.5.2 (2026-08-08)

### Bug Fixes

- Publish release wheels so Pi auto-updates can install
  ([#12](https://github.com/mzworthington/gpio-build-monitor/pull/12),
  [`f64faae`](https://github.com/mzworthington/gpio-build-monitor/commit/f64faaed8980ccdb31e4bbe1b5dab8f1eca01cf3))


## v0.5.1 (2026-08-08)

### Refactoring

- Enhance documentation and clarify deployment structure
  ([`ff3715a`](https://github.com/mzworthington/gpio-build-monitor/commit/ff3715a9f59e89c8a17ef3b7759a6b714fe596fc))


## v0.5.0 (2026-08-08)

### Features

- Show in scope repos and workflows
  ([`e28274d`](https://github.com/mzworthington/gpio-build-monitor/commit/e28274db302a66b92e2d8b11869bbdc50b2b8cee))

### Refactoring

- Enhance documentation and clarify deployment structure
  ([`ee34899`](https://github.com/mzworthington/gpio-build-monitor/commit/ee34899851f6724f6afbc77aa239993b9c06d511))


## v0.4.0 (2026-08-08)

### Features

- Deplopy ws web app
  ([`16522fc`](https://github.com/mzworthington/gpio-build-monitor/commit/16522fcc9bcde250db976e5a1eeb162e5593783a))

- Deplopy ws web app
  ([`cc196fc`](https://github.com/mzworthington/gpio-build-monitor/commit/cc196fcf80ae13b5f84f48a98e276b0292e6f02e))


## v0.3.0 (2026-08-08)

### Features

- Wake CI refresh from provider webhooks
  ([#11](https://github.com/mzworthington/gpio-build-monitor/pull/11),
  [`cf3057b`](https://github.com/mzworthington/gpio-build-monitor/commit/cf3057b30268bf5744c42f393058a901a4a2441f))

### Refactoring

- Split webhook providers behind an interface
  ([#11](https://github.com/mzworthington/gpio-build-monitor/pull/11),
  [`cf3057b`](https://github.com/mzworthington/gpio-build-monitor/commit/cf3057b30268bf5744c42f393058a901a4a2441f))


## v0.2.2 (2026-07-23)

### Chores

- Update changelog format and enhance semantic release configuration
  ([`b3495c4`](https://github.com/mzworthington/gpio-build-monitor/commit/b3495c4170b23de630201a09a90f0ff4de758e37))


## v0.2.0 (2026-07-23)

Baseline release before changelog automation. Features that already shipped:

### Features

- Poll GitHub Actions and CircleCI and aggregate status across configured repos
- Drive desk LEDs from aggregated CI status (blue / green / red / yellow / purple)
- Mock GPIO on non-Pi hosts so the same loop runs in local development
- Typer CLI (`monitor run`, `monitor check-config`) with integrations config and pin map
- Headless Pi deploy: systemd units, auto-update timer, and bootstrap/serve tooling
