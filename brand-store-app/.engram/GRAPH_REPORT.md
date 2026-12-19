# Graph Report - .  (2026-12-19)

## Corpus Check
- 257 files · ~206,336 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2108 nodes · 5085 edges · 86 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output
- Edge kinds: contains: 1679 · imports: 1454 · calls: 753 · imports_from: 560 · MODIFIES: 238 · ON_BRANCH: 122 · method: 102 · references: 89 · PARENT_OF: 60 · inherits: 15 · implements: 5 · cites: 4 · re_exports: 4


## Input Scope
- Requested: auto
- Resolved: committed (source: default-auto)
- Included files: 257 · Candidates: 702
- Excluded: 5 untracked · 27131 ignored · 5 sensitive · 0 missing committed
- Recommendation: Use --scope all or graphify.yaml inputs.corpus for a knowledge-base folder.

## Graph Freshness
- Built from Git commit: `1e5580b`
- Compare this hash to `git rev-parse HEAD` before trusting freshness-sensitive graph output.
## God Nodes (most connected - your core abstractions)
1. `db` - 55 edges
2. `authMiddleware()` - 31 edges
3. `adminOnlyMiddleware()` - 23 edges
4. `orders` - 22 edges
5. `products` - 21 edges
6. `unifiedConfig` - 19 edges
7. `users` - 18 edges
8. `TembusOnDemandProvider` - 18 edges
9. `TembusAggregatorProvider` - 17 edges
10. `productVariants` - 16 edges

## Surprising Connections (you probably didn't know these)
- `createConversation()` --calls--> `resolveBranchForChat()`  [EXTRACTED]
  src/services/chat/chatService.ts → src/services/chat/chatService.ts  _Bridges community 45 → community 26_
- `notify()` --calls--> `NotificationError`  [EXTRACTED]
  src/services/notifications/notificationService.ts → src/services/notifications/notificationService.ts  _Bridges community 70 → community 32_
- `addFlashSaleItem()` --calls--> `assertItemNotDuplicated()`  [EXTRACTED]
  src/services/promo/flashSaleRepository.ts → src/services/promo/flashSaleRepository.ts  _Bridges community 48 → community 40_
- `d4f150d chore: restore recovered application files` --ON_BRANCH--> `restore-recovered-files`  [EXTRACTED]
  git → git  _Bridges community 14 → community 9_
- `d4f150d chore: restore recovered application files` --ON_BRANCH--> `restore-recovered-files`  [EXTRACTED]
  git → git  _Bridges community 14 → community 44_

## Communities

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (76): wallets, walletTransactions, adminOnlyMiddleware(), authMiddleware(), BranchScopeOptions, clearRevocationCache(), isTokenRevoked(), requireRole() (+68 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (69): applyExperimentWinner(), assignBannerVariant(), bannerExperimentSchema, BannerMetrics, BannerVariantLike, bannerVariantSchema, computeVariantMetrics(), createBannerVariant() (+61 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (63): assertBranchDeactivatable(), assertBranchDeletable(), assertOndemandUsable(), BranchValidationCode, BranchValidationError, coerceCoordinate(), CoordinateKind, Coordinates (+55 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (65): loyaltyAccounts, loyaltyTransactions, adjustPoints(), AdjustPointsInput, createAccount(), earnPoints(), EarnPointsInput, EarnPointsResult (+57 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (58): createCsrfToken(), csrfMiddleware(), CsrfOptions, isExempt(), tokensMatch(), adminIpAllowlist(), clientIp(), consumeRateLimit() (+50 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (62): shippingSubsidyEvents, shippingSubsidyPlans, requireBranch(), scopedBranchId(), allocateCrossSubsidy(), applySubsidyMarkups(), buildAllocation(), clamp() (+54 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (58): customerGroupMembers, customerGroups, pricingRules, requirePermission(), accept(), AppliedPricingRule, baseEvaluation(), evaluatePricingRule() (+50 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (54): referralCodes, referrals, AdminReferralView, assertQualifyingOrder(), awardSide(), cancelReferral(), claimReferral(), ClaimReferralInput (+46 more)

### Community 8 - "Community 8"
Cohesion: 0.07
Nodes (46): reviewHelpfulVotes, reviewReports, reviews, ALLOWED_ATTRIBUTES, ALLOWED_TAGS, decodeNumericEntities(), DROP_WITH_CONTENT, dropBlockedElements() (+38 more)

### Community 9 - "Community 9"
Cohesion: 0.09
Nodes (52): backup/pre-secret-clean-main, backup/pre-secret-clean-recovery, main, rescue-recovered-15020f0, restore-recovered-files, sanitized-main, 020d2b2 docs(checklist): audit status Phase 3 Advanced, 4 baris partial jadi [~] dan rekap dihitung ulang, 0bc44bb feat(BR-013): dashboard cabang (+44 more)

### Community 10 - "Community 10"
Cohesion: 0.09
Nodes (40): AddItemInput, addItemToCart(), CartLine, CartPersistenceError, CartView, clearCartForUser(), generateRecoveryToken(), getCartView() (+32 more)

### Community 11 - "Community 11"
Cohesion: 0.09
Nodes (37): base32Decode(), base32Encode(), buildOtpauthUri(), counterToBuffer(), generateRecoveryCodes(), generateTotpSecret(), hotp(), normalizeRecoveryCode() (+29 more)

### Community 12 - "Community 12"
Cohesion: 0.07
Nodes (35): BranchAnalyticsEntry, BranchAnalyticsError, BranchAnalyticsErrorCode, BranchAnalyticsReport, BranchAnalyticsRollup, BranchRef, buildBranchAnalytics(), BuildBranchAnalyticsInput (+27 more)

### Community 13 - "Community 13"
Cohesion: 0.08
Nodes (37): AssembleBranchesOptions, BranchAvailability, BranchAvailabilityOptions, BranchAvailabilityResult, BranchStockAvailability, userAddresses, ShippingService, Coordinates (+29 more)

### Community 14 - "Community 14"
Cohesion: 0.07
Nodes (21): d4f150d chore: restore recovered application files, d4f150d chore: restore recovered application files, orders, shipments, admin_logs, users, banners, pages (+13 more)

### Community 15 - "Community 15"
Cohesion: 0.10
Nodes (32): clampRecommendationLimit(), CoPurchaseSignal, describeRecommendationBasis(), dominantStrategy(), isAvailable(), normalizeSeedProductIds(), PopularitySignal, rankRecommendations() (+24 more)

### Community 16 - "Community 16"
Cohesion: 0.10
Nodes (27): unifiedConfig, ARGON2_OPTIONS, defaultSettings(), ensureCatalog(), ensureInventory(), ensureLocation(), locationPayload(), seed() (+19 more)

### Community 17 - "Community 17"
Cohesion: 0.09
Nodes (15): ManualBankProvider, PaymentProvider, ENABLED_PAYMENTS, MidtransOptions, MidtransProvider, PaymentGatewayError, PaymentProvider, allowUnsignedWebhook() (+7 more)

### Community 18 - "Community 18"
Cohesion: 0.10
Nodes (32): assertTimeZone(), ChatHoursError, ChatHoursState, ChatSchedule, cloneSchedule(), DaySchedule, DEFAULT_CHAT_SCHEDULE, describeChatHours() (+24 more)

### Community 19 - "Community 19"
Cohesion: 0.10
Nodes (29): applyReceiveStock(), applyShipStock(), assertBranchesExist(), assertDistinctBranches(), assertTransferQuantity(), assertVariantExists(), createStockTransfer(), CreateStockTransferInput (+21 more)

### Community 20 - "Community 20"
Cohesion: 0.10
Nodes (28): assertBranchCanFulfill(), assertFulfillmentMode(), branchSellableStock(), BranchShipmentItem, BranchShipmentPlan, BranchSnapshot, BranchSnapshotInput, BranchTaggedItem (+20 more)

### Community 21 - "Community 21"
Cohesion: 0.12
Nodes (30): assertFlashSaleDiscount(), assertFlashSaleItemInput(), assertFlashSalePerUserLimit(), assertFlashSaleStock(), assertFlashSaleTitle(), assertFlashSaleWindow(), evaluateFlashSalePurchase(), FLASH_SALE_DISCOUNT_TYPES (+22 more)

### Community 22 - "Community 22"
Cohesion: 0.11
Nodes (23): ProviderDescriptor, RateComparisonEntry, ShippingService, Address, Dimensions, LogisticGatewayError, LogisticMode, LogisticProvider (+15 more)

### Community 23 - "Community 23"
Cohesion: 0.12
Nodes (24): buildCsv(), buildExport(), escapeCsvValue(), ExportColumn, ExportFormat, ExportResult, ExportType, unsupportedFormatError() (+16 more)

### Community 24 - "Community 24"
Cohesion: 0.13
Nodes (23): assertReservationInput(), BranchReleaseResult, BranchReservationResult, loadBranchRow(), loadProductId(), loadReferenceLogs(), releaseStockAtBranch(), reserveStockAtBranch() (+15 more)

### Community 25 - "Community 25"
Cohesion: 0.13
Nodes (21): exportProducts(), buildPageSeo(), buildProductSeo(), clampText(), DEFAULT_SITE, firstImage(), getPageSeo(), getProductSeo() (+13 more)

### Community 26 - "Community 26"
Cohesion: 0.11
Nodes (26): AppendMessageInput, BranchStockRow, ChatSenderRole, ChatStatus, countOpenConversations(), CreateConversationInput, getChatHours(), getChatScheduleForBranch() (+18 more)

### Community 27 - "Community 27"
Cohesion: 0.13
Nodes (22): metricsMiddleware(), Alert, AlertThresholds, applySample(), bucketIndex(), DEFAULT_ALERT_THRESHOLDS, emptyStats(), evaluateAlerts() (+14 more)

### Community 28 - "Community 28"
Cohesion: 0.09
Nodes (15): closeRedis(), client, closeDatabase(), pingDatabase(), app, server, app, server (+7 more)

### Community 29 - "Community 29"
Cohesion: 0.14
Nodes (20): notifications, wishlists, wishlistRoutes, addToWishlist(), BackInStockInput, dedupeProductIds(), deliverWishlistAlert(), discountPercent() (+12 more)

### Community 30 - "Community 30"
Cohesion: 0.17
Nodes (25): cart_items, carts, flash_sale_items, flash_sales, order_disputes, order_logs, orders, payment_webhooks (+17 more)

### Community 31 - "Community 31"
Cohesion: 0.15
Nodes (21): ADMIN_DEFAULTS, ADMIN_PERMISSIONS, assertPermission(), BRANCH_ADMIN_DEFAULTS, canGrant(), defaultsForRole(), diffPermissions(), effectivePermissions() (+13 more)

### Community 32 - "Community 32"
Cohesion: 0.13
Nodes (19): notificationPreferences, notificationTemplates, ChannelDecision, DEFAULT_PREFERENCES, DEFAULT_TEMPLATES, ensureDefaultTemplates(), listNotifications(), listPreferences() (+11 more)

### Community 33 - "Community 33"
Cohesion: 0.18
Nodes (18): db, categories, OrderItemDraft, base64UrlDecode(), base64UrlEncode(), buildCursorPage(), clampPageSize(), CursorPage (+10 more)

### Community 34 - "Community 34"
Cohesion: 0.14
Nodes (19): buildFinanceCsv(), computeFinancialSummary(), computeMargin(), EXCLUDED_STATUSES, FinanceError, FinanceOrderRow, FinanceRefundRow, FinancialSummary (+11 more)

### Community 35 - "Community 35"
Cohesion: 0.16
Nodes (17): isValidPhone(), maskPhone(), normalizePhoneNumber(), phoneSchema, readSmsConfig(), renderOtpMessage(), selectSmsProvider(), sendOtpSms() (+9 more)

### Community 36 - "Community 36"
Cohesion: 0.12
Nodes (16): adjustBranchStock(), AdjustBranchStockInput, BranchInventoryItem, ensureBranchRow(), listBranchInventory(), listBranchInventoryLogs(), syncVariantAggregate(), approveStockTransfer() (+8 more)

### Community 37 - "Community 37"
Cohesion: 0.18
Nodes (18): actorKey(), branchKey(), classifyPresence(), EMPTY_PRESENCE, listPresence(), markOffline(), maskLabel(), normalizeTypingState() (+10 more)

### Community 38 - "Community 38"
Cohesion: 0.19
Nodes (12): logger, logHttpRequest(), requestLogger(), isSensitiveKey(), maskCardLike(), maskEmail(), maskIpAddress(), maskPhone() (+4 more)

### Community 39 - "Community 39"
Cohesion: 0.25
Nodes (17): applyRelease(), applyReserve(), assertBranchStockRow(), assertQuantity(), BranchStockError, BranchStockErrorCode, BranchStockRow, canFulfill() (+9 more)

### Community 40 - "Community 40"
Cohesion: 0.12
Nodes (18): assertItemNotDuplicated(), checkFlashSaleAvailability(), CreateFlashSaleInput, CreateFlashSaleItemInput, FlashSaleLineView, FlashSalePurchaseInput, FlashSalePurchaseResult, FlashSaleRecord (+10 more)

### Community 41 - "Community 41"
Cohesion: 0.23
Nodes (13): ensureRedisConnected(), getRedisClient(), redisPing(), clearFailureCache(), clearFailures(), failureKey(), getLockState(), lockKey() (+5 more)

### Community 42 - "Community 42"
Cohesion: 0.18
Nodes (17): userDevices, buildApnsPayload(), buildFcmMessage(), deliverToDevice(), deviceRegistrationSchema, isProviderConfigured(), listDevices(), PUSH_PLATFORMS (+9 more)

### Community 43 - "Community 43"
Cohesion: 0.21
Nodes (12): AdminActionInput, isUuid(), listAdminActions(), recordAdminAction(), AdminUserError, countAdmins(), getCustomerDetail(), listCustomers() (+4 more)

### Community 44 - "Community 44"
Cohesion: 0.36
Nodes (18): backup/pre-secret-clean-main, backup/pre-secret-clean-recovery, main, rescue-recovered-15020f0, restore-recovered-files, sanitized-main, 15020f0 chore(sync): sync remote changes and finalize push notification mock, 3364f6a feat(notifications): add mock push notification service and update checklist (+10 more)

### Community 45 - "Community 45"
Cohesion: 0.18
Nodes (14): appendMessage(), ChatError, claimConversation(), closeConversation(), createConversation(), getConversationForStaff(), getConversationForUser(), markConversationRead() (+6 more)

### Community 46 - "Community 46"
Cohesion: 0.22
Nodes (4): LogisticProvider, pickNumber(), pickString(), TembusOnDemandProvider

### Community 47 - "Community 47"
Cohesion: 0.18
Nodes (4): LogisticProvider, pickNumber(), pickString(), TembusAggregatorProvider

### Community 48 - "Community 48"
Cohesion: 0.19
Nodes (15): addFlashSaleItem(), createFlashSale(), deleteFlashSale(), getFlashSaleRecord(), getFlashSaleView(), removeFlashSaleItem(), updateFlashSale(), updateFlashSaleItem() (+7 more)

### Community 49 - "Community 49"
Cohesion: 0.18
Nodes (12): flashSaleItems, flashSalePurchases, flashSales, orderDisputes, orderLogs, payments, paymentWebhooks, productImages (+4 more)

### Community 50 - "Community 50"
Cohesion: 0.21
Nodes (14): categories, order_items, orders, products, promo_usages, promos, public.categories, public.orders (+6 more)

### Community 51 - "Community 51"
Cohesion: 0.29
Nodes (12): addCartItem(), calculateShippingRates(), Cart, CartItem, clearCart(), getCart(), memoryCarts, mergeCarts() (+4 more)

### Community 52 - "Community 52"
Cohesion: 0.19
Nodes (9): shipments, CreateShipmentParams, TrackingInfo, createShipmentForOrder(), CreateShipmentInput, persistTracking(), syncOrderFromShipment(), logisticsRoutes (+1 more)

### Community 53 - "Community 53"
Cohesion: 0.19
Nodes (11): maxDays(), RateCalculationParams, FailureResolution, FailureResolutionAction, isTerminalShipmentStatus(), normalizeShipmentStatus(), OrderStatus, RAW_STATUS_MAP (+3 more)

### Community 54 - "Community 54"
Cohesion: 0.24
Nodes (9): AdminPermissionState, getAdminPermissionState(), isPersistedUserId(), loadPermissionOverrides(), ReplaceOverridesInput, replaceUserOverrides(), AdminPermission, PermissionOverride (+1 more)

### Community 55 - "Community 55"
Cohesion: 0.29
Nodes (10): CliArgs, ledgerExists(), loadMigrations(), main(), MigrationFile, MIGRATIONS_DIR, parseArgs(), printHelp() (+2 more)

### Community 56 - "Community 56"
Cohesion: 0.27
Nodes (1): LogisticAggregator

### Community 57 - "Community 57"
Cohesion: 0.24
Nodes (9): app, readOrder(), readShipment(), rowsOf(), RUN_ID, seedOrder(), server, stub (+1 more)

### Community 58 - "Community 58"
Cohesion: 0.31
Nodes (9): canTransition(), isOrderStatus(), isTerminal(), nextStatuses(), ORDER_TRANSITIONS, OrderStatus, TERMINAL_STATUSES, TransitionResult (+1 more)

### Community 59 - "Community 59"
Cohesion: 0.20
Nodes (7): assembleBranches(), BranchAvailabilityRow, listProductBranchAvailability(), ProductNotFoundError, BANDUNG, CUSTOMER, SURABAYA

### Community 60 - "Community 60"
Cohesion: 0.36
Nodes (7): orders, ensureTemplate(), notifyOrderByNumber(), notifyOrderEvent(), ORDER_EVENT_TEMPLATES, OrderNotificationContext, templateForOrderEvent()

### Community 61 - "Community 61"
Cohesion: 0.46
Nodes (7): categories, customer_group_members, customer_groups, pricing_rules, product_variants, products, users

### Community 62 - "Community 62"
Cohesion: 0.32
Nodes (5): app, readOrder(), rowsOf(), seedOrder(), server

### Community 63 - "Community 63"
Cohesion: 0.33
Nodes (5): AdminAlert, AlertOptions, buildAdminAlerts(), classifyStock(), products

### Community 64 - "Community 64"
Cohesion: 0.43
Nodes (5): branchIdOf(), BranchScopeDecision, BranchScopeDenialCode, resolveBranchAccess(), ScopeUser

### Community 65 - "Community 65"
Cohesion: 0.57
Nodes (6): admin_totp, chat_conversations, chat_messages, products, store_locations, users

### Community 66 - "Community 66"
Cohesion: 0.62
Nodes (6): orders, products, shipping_subsidy_events, shipping_subsidy_plans, store_locations, users

### Community 67 - "Community 67"
Cohesion: 0.29
Nodes (2): EventEmitter, RealtimeHub

### Community 68 - "Community 68"
Cohesion: 0.53
Nodes (5): buildChartSeries(), ChartSeries, DailyPoint, fillDailySeries(), isoDay()

### Community 69 - "Community 69"
Cohesion: 0.40
Nodes (2): socialAuthSchema, SocialAuthService

### Community 70 - "Community 70"
Cohesion: 0.53
Nodes (5): buildDeepLink(), decideChannels(), getPreference(), notify(), renderTemplate()

### Community 71 - "Community 71"
Cohesion: 0.33
Nodes (3): results, stamp, today

### Community 72 - "Community 72"
Cohesion: 0.53
Nodes (4): formatOrderNumber(), orderNumberPrefix(), parseOrderNumber(), date

### Community 73 - "Community 73"
Cohesion: 0.50
Nodes (1): TypingThrottle

### Community 74 - "Community 74"
Cohesion: 0.80
Nodes (4): inventory_logs, product_variants, products, users

### Community 75 - "Community 75"
Cohesion: 0.60
Nodes (4): notification_preferences, notification_templates, notifications, users

### Community 76 - "Community 76"
Cohesion: 0.70
Nodes (4): product_variants, stock_transfers, store_locations, users

### Community 77 - "Community 77"
Cohesion: 0.70
Nodes (4): flash_sale_items, flash_sale_purchases, orders, users

### Community 78 - "Community 78"
Cohesion: 0.70
Nodes (4): orders, referral_codes, referrals, users

### Community 79 - "Community 79"
Cohesion: 0.70
Nodes (4): review_helpful_votes, reviews, user_devices, users

### Community 80 - "Community 80"
Cohesion: 0.40
Nodes (3): bannerListDuration, failures, productListDuration

### Community 81 - "Community 81"
Cohesion: 0.83
Nodes (3): branch_inventory, product_variants, store_locations

### Community 82 - "Community 82"
Cohesion: 1.00
Nodes (3): loyalty_accounts, loyalty_transactions, users

### Community 83 - "Community 83"
Cohesion: 0.83
Nodes (3): banner_events, banners, users

### Community 84 - "Community 84"
Cohesion: 1.00
Nodes (3): banner_experiments, banner_variants, banners

### Community 85 - "Community 85"
Cohesion: 1.00
Nodes (2): admin_permission_grants, users

## Knowledge Gaps
- **423 isolated node(s):** `categories`, `promos`, `settings`, `store_locations`, `users` (+418 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Community 56`** (1 nodes): `LogisticAggregator`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 67`** (2 nodes): `EventEmitter`, `RealtimeHub`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 69`** (2 nodes): `socialAuthSchema`, `SocialAuthService`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 73`** (1 nodes): `TypingThrottle`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 85`** (2 nodes): `admin_permission_grants`, `users`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `db` connect `Community 33` to `Community 63`, `Community 43`, `Community 12`, `Community 68`, `Community 54`, `Community 69`, `Community 11`, `Community 13`, `Community 36`, `Community 24`, `Community 20`, `Community 19`, `Community 10`, `Community 23`, `Community 25`, `Community 26`, `Community 2`, `Community 1`, `Community 28`, `Community 16`, `Community 34`, `Community 52`, `Community 3`, `Community 32`, `Community 60`, `Community 42`, `Community 6`, `Community 40`, `Community 15`, `Community 7`, `Community 14`, `Community 8`, `Community 51`, `Community 0`, `Community 5`, `Community 29`, `Community 35`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **Why does `TembusOnDemandProvider` connect `Community 46` to `Community 14`, `Community 22`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Why does `TembusAggregatorProvider` connect `Community 47` to `Community 14`, `Community 22`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **What connects `categories`, `promos`, `settings` to the rest of the system?**
  _423 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05128205128205128 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05269497139415839 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05468215994531784 - nodes in this community are weakly interconnected._