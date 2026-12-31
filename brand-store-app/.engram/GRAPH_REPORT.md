# Graph Report - .  (2026-12-31)

## Corpus Check
- 269 files · ~219,843 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2225 nodes · 5377 edges · 94 communities detected
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output
- Edge kinds: contains: 1773 · imports: 1531 · calls: 816 · imports_from: 600 · MODIFIES: 238 · ON_BRANCH: 129 · method: 106 · references: 89 · PARENT_OF: 67 · inherits: 15 · implements: 5 · cites: 4 · re_exports: 4


## Input Scope
- Requested: auto
- Resolved: committed (source: default-auto)
- Included files: 269 · Candidates: 784
- Excluded: 0 untracked · 27131 ignored · 7 sensitive · 0 missing committed
- Recommendation: Use --scope all or graphify.yaml inputs.corpus for a knowledge-base folder.

## Graph Freshness
- Built from Git commit: `ef8e6f5`
- Compare this hash to `git rev-parse HEAD` before trusting freshness-sensitive graph output.
## God Nodes (most connected - your core abstractions)
1. `db` - 57 edges
2. `authMiddleware()` - 34 edges
3. `adminOnlyMiddleware()` - 24 edges
4. `unifiedConfig` - 22 edges
5. `orders` - 22 edges
6. `products` - 21 edges
7. `users` - 19 edges
8. `TembusOnDemandProvider` - 18 edges
9. `recordAdminAction()` - 17 edges
10. `TembusAggregatorProvider` - 17 edges

## Surprising Connections (you probably didn't know these)
- `BranchAnalyticsReport` --calls--> `resolveAnalyticsWindow()`  [EXTRACTED]
  src/services/admin/branchAnalytics.ts → src/services/admin/branchAnalytics.ts  _Bridges community 58 → community 68_
- `createConversation()` --calls--> `resolveBranchForChat()`  [EXTRACTED]
  src/services/chat/chatService.ts → src/services/chat/chatService.ts  _Bridges community 47 → community 29_
- `notify()` --calls--> `NotificationError`  [EXTRACTED]
  src/services/notifications/notificationService.ts → src/services/notifications/notificationService.ts  _Bridges community 79 → community 34_
- `addFlashSaleItem()` --calls--> `assertItemNotDuplicated()`  [EXTRACTED]
  src/services/promo/flashSaleRepository.ts → src/services/promo/flashSaleRepository.ts  _Bridges community 51 → community 43_
- `d4f150d chore: restore recovered application files` --ON_BRANCH--> `restore-recovered-files`  [EXTRACTED]
  git → git  _Bridges community 3 → community 7_

## Communities

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (71): wallets, walletTransactions, adminOnlyMiddleware(), featureGate(), promoSchema, validatePromoSchema, adjustSchema, creditSchema (+63 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (69): applyExperimentWinner(), assignBannerVariant(), bannerExperimentSchema, BannerMetrics, BannerVariantLike, bannerVariantSchema, computeVariantMetrics(), createBannerVariant() (+61 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (62): shippingSubsidyEvents, shippingSubsidyPlans, requireBranch(), scopedBranchId(), allocateCrossSubsidy(), applySubsidyMarkups(), buildAllocation(), clamp() (+54 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (32): socialAuthSchema, SocialAuthService, d4f150d chore: restore recovered application files, d4f150d chore: restore recovered application files, orders, shipments, admin_logs, users (+24 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (58): customerGroupMembers, customerGroups, pricingRules, requirePermission(), accept(), AppliedPricingRule, baseEvaluation(), evaluatePricingRule() (+50 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (55): loyaltyAccounts, loyaltyTransactions, adjustPoints(), AdjustPointsInput, createAccount(), earnPoints(), EarnPointsInput, EarnPointsResult (+47 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (54): referralCodes, referrals, AdminReferralView, assertQualifyingOrder(), awardSide(), cancelReferral(), claimReferral(), ClaimReferralInput (+46 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (59): backup/pre-secret-clean-main, backup/pre-secret-clean-recovery, main, rescue-recovered-15020f0, restore-recovered-files, sanitized-main, 020d2b2 docs(checklist): audit status Phase 3 Advanced, 4 baris partial jadi [~] dan rekap dihitung ulang, 0bc44bb feat(BR-013): dashboard cabang (+51 more)

### Community 8 - "Community 8"
Cohesion: 0.08
Nodes (46): adjustBranchStock(), AdjustBranchStockInput, BranchInventoryItem, ensureBranchRow(), syncVariantAggregate(), assertReservationInput(), BranchReleaseResult, BranchReservationResult (+38 more)

### Community 9 - "Community 9"
Cohesion: 0.07
Nodes (46): reviewHelpfulVotes, reviewReports, reviews, ALLOWED_ATTRIBUTES, ALLOWED_TAGS, decodeNumericEntities(), DROP_WITH_CONTENT, dropBlockedElements() (+38 more)

### Community 10 - "Community 10"
Cohesion: 0.09
Nodes (37): base32Decode(), base32Encode(), buildOtpauthUri(), counterToBuffer(), generateRecoveryCodes(), generateTotpSecret(), hotp(), normalizeRecoveryCode() (+29 more)

### Community 11 - "Community 11"
Cohesion: 0.08
Nodes (39): assertNotProtectedKey(), BrandProfile, brandProfileSchema, cartAbandonmentSettingSchema, chatHoursSettingSchema, ConfigError, DEFAULT_FEATURE_FLAGS, featureFlagsSchema (+31 more)

### Community 12 - "Community 12"
Cohesion: 0.08
Nodes (37): AssembleBranchesOptions, BranchAvailability, BranchAvailabilityOptions, BranchAvailabilityResult, BranchStockAvailability, userAddresses, ShippingService, Coordinates (+29 more)

### Community 13 - "Community 13"
Cohesion: 0.09
Nodes (30): unifiedConfig, client, closeDatabase(), pingDatabase(), ARGON2_OPTIONS, defaultSettings(), ensureCatalog(), ensureInventory() (+22 more)

### Community 14 - "Community 14"
Cohesion: 0.10
Nodes (32): clampRecommendationLimit(), CoPurchaseSignal, describeRecommendationBasis(), dominantStrategy(), isAvailable(), normalizeSeedProductIds(), PopularitySignal, rankRecommendations() (+24 more)

### Community 15 - "Community 15"
Cohesion: 0.10
Nodes (27): createBranchAccountSchema, branchIdOf(), BranchScopeDecision, BranchScopeDenialCode, isPusatRole(), resolveBranchAccess(), ScopeUser, authMiddleware() (+19 more)

### Community 16 - "Community 16"
Cohesion: 0.11
Nodes (28): uploadAdminRoutes, uploadPublicRoutes, buildObjectKey(), deleteObject(), endpointUrl(), ensureBucket(), EXTENSION_BY_MIME, getObject() (+20 more)

### Community 17 - "Community 17"
Cohesion: 0.10
Nodes (30): applyReceiveStock(), applyShipStock(), assertBranchesExist(), assertDistinctBranches(), assertTransferQuantity(), assertVariantExists(), cancelStockTransfer(), createStockTransfer() (+22 more)

### Community 18 - "Community 18"
Cohesion: 0.10
Nodes (32): assertTimeZone(), ChatHoursError, ChatHoursState, ChatSchedule, cloneSchedule(), DaySchedule, DEFAULT_CHAT_SCHEDULE, describeChatHours() (+24 more)

### Community 19 - "Community 19"
Cohesion: 0.12
Nodes (27): ensureRedisConnected(), getRedisClient(), redisPing(), adminIpAllowlist(), clientIp(), ClientIpInput, connectionRemoteAddress(), consumeRateLimit() (+19 more)

### Community 20 - "Community 20"
Cohesion: 0.12
Nodes (30): assertFlashSaleDiscount(), assertFlashSaleItemInput(), assertFlashSalePerUserLimit(), assertFlashSaleStock(), assertFlashSaleTitle(), assertFlashSaleWindow(), evaluateFlashSalePurchase(), FLASH_SALE_DISCOUNT_TYPES (+22 more)

### Community 21 - "Community 21"
Cohesion: 0.11
Nodes (13): ManualBankProvider, PaymentProvider, ENABLED_PAYMENTS, MidtransOptions, MidtransProvider, PaymentGatewayError, PaymentProvider, paymentManager (+5 more)

### Community 22 - "Community 22"
Cohesion: 0.12
Nodes (27): assertBranchCanFulfill(), assertFulfillmentMode(), branchSellableStock(), BranchShipmentItem, BranchShipmentPlan, BranchSnapshot, BranchSnapshotInput, BranchTaggedItem (+19 more)

### Community 23 - "Community 23"
Cohesion: 0.10
Nodes (26): securityHeadersMiddleware(), adminRoutes, analyticsRoutes, authRoutes, cartAdminRoutes, cartRoutes, loadAbandonmentPolicy(), loadRecoveryBaseUrl() (+18 more)

### Community 24 - "Community 24"
Cohesion: 0.15
Nodes (25): assertBranchDeactivatable(), assertBranchDeletable(), assertOndemandUsable(), BranchValidationCode, BranchValidationError, coerceCoordinate(), CoordinateKind, Coordinates (+17 more)

### Community 25 - "Community 25"
Cohesion: 0.11
Nodes (23): ProviderDescriptor, RateComparisonEntry, ShippingService, Address, Dimensions, LogisticGatewayError, LogisticMode, LogisticProvider (+15 more)

### Community 26 - "Community 26"
Cohesion: 0.12
Nodes (23): buildCsv(), buildExport(), escapeCsvValue(), ExportColumn, ExportFormat, ExportResult, unsupportedFormatError(), buildProductImportTemplate() (+15 more)

### Community 27 - "Community 27"
Cohesion: 0.16
Nodes (22): AddItemInput, addItemToCart(), CartLine, CartPersistenceError, CartView, clearCartForUser(), generateRecoveryToken(), getCartView() (+14 more)

### Community 28 - "Community 28"
Cohesion: 0.13
Nodes (21): exportProducts(), buildPageSeo(), buildProductSeo(), clampText(), DEFAULT_SITE, firstImage(), getPageSeo(), getProductSeo() (+13 more)

### Community 29 - "Community 29"
Cohesion: 0.11
Nodes (26): AppendMessageInput, BranchStockRow, ChatSenderRole, ChatStatus, countOpenConversations(), CreateConversationInput, getChatHours(), getChatScheduleForBranch() (+18 more)

### Community 30 - "Community 30"
Cohesion: 0.13
Nodes (22): metricsMiddleware(), Alert, AlertThresholds, applySample(), bucketIndex(), DEFAULT_ALERT_THRESHOLDS, emptyStats(), evaluateAlerts() (+14 more)

### Community 31 - "Community 31"
Cohesion: 0.14
Nodes (20): notifications, wishlists, wishlistRoutes, addToWishlist(), BackInStockInput, dedupeProductIds(), deliverWishlistAlert(), discountPercent() (+12 more)

### Community 32 - "Community 32"
Cohesion: 0.17
Nodes (25): cart_items, carts, flash_sale_items, flash_sales, order_disputes, order_logs, orders, payment_webhooks (+17 more)

### Community 33 - "Community 33"
Cohesion: 0.15
Nodes (21): ADMIN_DEFAULTS, ADMIN_PERMISSIONS, assertPermission(), BRANCH_ADMIN_DEFAULTS, canGrant(), defaultsForRole(), diffPermissions(), effectivePermissions() (+13 more)

### Community 34 - "Community 34"
Cohesion: 0.13
Nodes (19): notificationPreferences, notificationTemplates, ChannelDecision, DEFAULT_PREFERENCES, DEFAULT_TEMPLATES, ensureDefaultTemplates(), listNotifications(), listPreferences() (+11 more)

### Community 35 - "Community 35"
Cohesion: 0.14
Nodes (20): refunds, buildFinanceCsv(), computeFinancialSummary(), computeMargin(), EXCLUDED_STATUSES, FinanceError, FinanceOrderRow, FinanceRefundRow (+12 more)

### Community 36 - "Community 36"
Cohesion: 0.11
Nodes (19): assertBranchExists(), createBranchAccount(), CreateBranchAccountInput, listBranchAccounts(), ListBranchAccountsOptions, parseOrThrow(), SAFE_FIELDS, updateBranchAccount() (+11 more)

### Community 37 - "Community 37"
Cohesion: 0.18
Nodes (18): db, categories, OrderItemDraft, base64UrlDecode(), base64UrlEncode(), buildCursorPage(), clampPageSize(), CursorPage (+10 more)

### Community 38 - "Community 38"
Cohesion: 0.16
Nodes (17): isValidPhone(), maskPhone(), normalizePhoneNumber(), phoneSchema, readSmsConfig(), renderOtpMessage(), selectSmsProvider(), sendOtpSms() (+9 more)

### Community 39 - "Community 39"
Cohesion: 0.16
Nodes (20): settings, applyStoredGatewayConfig(), defaultStoredGatewayConfig(), envMidtransConfigured(), GATEWAY_NAMES, GatewayConfigError, GatewayConfigUpdate, GatewayName (+12 more)

### Community 40 - "Community 40"
Cohesion: 0.18
Nodes (18): actorKey(), branchKey(), classifyPresence(), EMPTY_PRESENCE, listPresence(), markOffline(), maskLabel(), normalizeTypingState() (+10 more)

### Community 41 - "Community 41"
Cohesion: 0.19
Nodes (12): logger, logHttpRequest(), requestLogger(), isSensitiveKey(), maskCardLike(), maskEmail(), maskIpAddress(), maskPhone() (+4 more)

### Community 42 - "Community 42"
Cohesion: 0.18
Nodes (14): AdminActionInput, isUuid(), listAdminActions(), recordAdminAction(), ExportType, AdminUserError, countAdmins(), countSuperAdmins() (+6 more)

### Community 43 - "Community 43"
Cohesion: 0.12
Nodes (18): assertItemNotDuplicated(), checkFlashSaleAvailability(), CreateFlashSaleInput, CreateFlashSaleItemInput, FlashSaleLineView, FlashSalePurchaseInput, FlashSalePurchaseResult, FlashSaleRecord (+10 more)

### Community 44 - "Community 44"
Cohesion: 0.18
Nodes (16): AbandonmentPolicy, buildRecoveryLink(), CartSnapshot, clampInt(), classifyCartForRecovery(), DEFAULT_ABANDONMENT_POLICY, isAbandoned(), isRecoveryTokenExpired() (+8 more)

### Community 45 - "Community 45"
Cohesion: 0.18
Nodes (17): userDevices, buildApnsPayload(), buildFcmMessage(), deliverToDevice(), deviceRegistrationSchema, isProviderConfigured(), listDevices(), PUSH_PLATFORMS (+9 more)

### Community 46 - "Community 46"
Cohesion: 0.36
Nodes (18): backup/pre-secret-clean-main, backup/pre-secret-clean-recovery, main, rescue-recovered-15020f0, restore-recovered-files, sanitized-main, 15020f0 chore(sync): sync remote changes and finalize push notification mock, 3364f6a feat(notifications): add mock push notification service and update checklist (+10 more)

### Community 47 - "Community 47"
Cohesion: 0.18
Nodes (14): appendMessage(), ChatError, claimConversation(), closeConversation(), createConversation(), getConversationForStaff(), getConversationForUser(), markConversationRead() (+6 more)

### Community 48 - "Community 48"
Cohesion: 0.22
Nodes (4): LogisticProvider, pickNumber(), pickString(), TembusOnDemandProvider

### Community 49 - "Community 49"
Cohesion: 0.20
Nodes (13): tracingMiddleware(), buildSpanProcessors(), formatTraceparent(), getTracer(), initTracing(), isTracingInitialized(), parseOtlpHeaders(), readEnabledFlag() (+5 more)

### Community 50 - "Community 50"
Cohesion: 0.18
Nodes (4): LogisticProvider, pickNumber(), pickString(), TembusAggregatorProvider

### Community 51 - "Community 51"
Cohesion: 0.19
Nodes (15): addFlashSaleItem(), createFlashSale(), deleteFlashSale(), getFlashSaleRecord(), getFlashSaleView(), removeFlashSaleItem(), updateFlashSale(), updateFlashSaleItem() (+7 more)

### Community 52 - "Community 52"
Cohesion: 0.16
Nodes (14): BranchRef, LowStockItem, LowStockRow, OrderBranchLine, RefundLine, ActiveReservationRow, BranchDashboardBody, BranchDashboardError (+6 more)

### Community 53 - "Community 53"
Cohesion: 0.18
Nodes (12): flashSaleItems, flashSalePurchases, flashSales, orderDisputes, orderLogs, payments, paymentWebhooks, productImages (+4 more)

### Community 54 - "Community 54"
Cohesion: 0.21
Nodes (14): categories, order_items, orders, products, promo_usages, promos, public.categories, public.orders (+6 more)

### Community 55 - "Community 55"
Cohesion: 0.29
Nodes (12): addCartItem(), calculateShippingRates(), Cart, CartItem, clearCart(), getCart(), memoryCarts, mergeCarts() (+4 more)

### Community 56 - "Community 56"
Cohesion: 0.19
Nodes (9): shipments, CreateShipmentParams, TrackingInfo, createShipmentForOrder(), CreateShipmentInput, persistTracking(), syncOrderFromShipment(), logisticsRoutes (+1 more)

### Community 57 - "Community 57"
Cohesion: 0.19
Nodes (11): maxDays(), RateCalculationParams, FailureResolution, FailureResolutionAction, isTerminalShipmentStatus(), normalizeShipmentStatus(), OrderStatus, RAW_STATUS_MAP (+3 more)

### Community 58 - "Community 58"
Cohesion: 0.23
Nodes (11): BranchAnalyticsEntry, BranchAnalyticsErrorCode, BranchAnalyticsReport, BranchAnalyticsRollup, buildBranchAnalytics(), BuildBranchAnalyticsInput, isRevenue(), num() (+3 more)

### Community 59 - "Community 59"
Cohesion: 0.19
Nodes (8): midtransSignature(), runExtendedSmoke(), startTembusStub(), form, png, results, stamp, today

### Community 60 - "Community 60"
Cohesion: 0.37
Nodes (10): clearFailureCache(), clearFailures(), failureKey(), getLockState(), lockKey(), LockState, memoryFailures, memoryKey() (+2 more)

### Community 61 - "Community 61"
Cohesion: 0.21
Nodes (8): closeRedis(), createApp(), app, ip(), request(), app, ip(), request()

### Community 62 - "Community 62"
Cohesion: 0.24
Nodes (9): AdminPermissionState, getAdminPermissionState(), isPersistedUserId(), loadPermissionOverrides(), ReplaceOverridesInput, replaceUserOverrides(), AdminPermission, PermissionOverride (+1 more)

### Community 63 - "Community 63"
Cohesion: 0.29
Nodes (10): CliArgs, ledgerExists(), loadMigrations(), main(), MigrationFile, MIGRATIONS_DIR, parseArgs(), printHelp() (+2 more)

### Community 64 - "Community 64"
Cohesion: 0.27
Nodes (1): LogisticAggregator

### Community 65 - "Community 65"
Cohesion: 0.18
Nodes (5): ChatBroadcast, EventEmitter, PresenceBroadcast, RealtimeHub, TypingBroadcast

### Community 66 - "Community 66"
Cohesion: 0.24
Nodes (9): app, readOrder(), readShipment(), rowsOf(), RUN_ID, seedOrder(), server, stub (+1 more)

### Community 67 - "Community 67"
Cohesion: 0.31
Nodes (9): canTransition(), isOrderStatus(), isTerminal(), nextStatuses(), ORDER_TRANSITIONS, OrderStatus, TERMINAL_STATUSES, TransitionResult (+1 more)

### Community 68 - "Community 68"
Cohesion: 0.22
Nodes (7): BranchAnalyticsError, resolveAnalyticsWindow(), branches, lowStock, orderBranches, refunds, sales

### Community 69 - "Community 69"
Cohesion: 0.20
Nodes (7): assembleBranches(), BranchAvailabilityRow, listProductBranchAvailability(), ProductNotFoundError, BANDUNG, CUSTOMER, SURABAYA

### Community 70 - "Community 70"
Cohesion: 0.33
Nodes (5): createCsrfToken(), csrfMiddleware(), CsrfOptions, isExempt(), tokensMatch()

### Community 71 - "Community 71"
Cohesion: 0.36
Nodes (7): orders, ensureTemplate(), notifyOrderByNumber(), notifyOrderEvent(), ORDER_EVENT_TEMPLATES, OrderNotificationContext, templateForOrderEvent()

### Community 72 - "Community 72"
Cohesion: 0.46
Nodes (7): categories, customer_group_members, customer_groups, pricing_rules, product_variants, products, users

### Community 73 - "Community 73"
Cohesion: 0.32
Nodes (2): allowUnsignedWebhook(), PaymentGatewayManager

### Community 74 - "Community 74"
Cohesion: 0.32
Nodes (5): app, readOrder(), rowsOf(), seedOrder(), server

### Community 75 - "Community 75"
Cohesion: 0.33
Nodes (5): AdminAlert, AlertOptions, buildAdminAlerts(), classifyStock(), products

### Community 76 - "Community 76"
Cohesion: 0.57
Nodes (6): admin_totp, chat_conversations, chat_messages, products, store_locations, users

### Community 77 - "Community 77"
Cohesion: 0.62
Nodes (6): orders, products, shipping_subsidy_events, shipping_subsidy_plans, store_locations, users

### Community 78 - "Community 78"
Cohesion: 0.53
Nodes (5): buildChartSeries(), ChartSeries, DailyPoint, fillDailySeries(), isoDay()

### Community 79 - "Community 79"
Cohesion: 0.53
Nodes (5): buildDeepLink(), decideChannels(), getPreference(), notify(), renderTemplate()

### Community 80 - "Community 80"
Cohesion: 0.50
Nodes (1): TypingThrottle

### Community 81 - "Community 81"
Cohesion: 0.50
Nodes (4): assertProductionConfig(), INSECURE_JWT_SECRETS, INSECURE_REFRESH_SECRETS, productionConfigIssues()

### Community 82 - "Community 82"
Cohesion: 0.80
Nodes (4): inventory_logs, product_variants, products, users

### Community 83 - "Community 83"
Cohesion: 0.70
Nodes (4): product_variants, stock_transfers, store_locations, users

### Community 84 - "Community 84"
Cohesion: 0.70
Nodes (4): flash_sale_items, flash_sale_purchases, orders, users

### Community 85 - "Community 85"
Cohesion: 0.70
Nodes (4): orders, referral_codes, referrals, users

### Community 86 - "Community 86"
Cohesion: 0.70
Nodes (4): review_helpful_votes, reviews, user_devices, users

### Community 87 - "Community 87"
Cohesion: 0.40
Nodes (3): bannerListDuration, failures, productListDuration

### Community 88 - "Community 88"
Cohesion: 0.40
Nodes (1): branch

### Community 89 - "Community 89"
Cohesion: 0.83
Nodes (3): branch_inventory, product_variants, store_locations

### Community 90 - "Community 90"
Cohesion: 1.00
Nodes (3): loyalty_accounts, loyalty_transactions, users

### Community 91 - "Community 91"
Cohesion: 0.83
Nodes (3): banner_events, banners, users

### Community 92 - "Community 92"
Cohesion: 1.00
Nodes (3): banner_experiments, banner_variants, banners

### Community 93 - "Community 93"
Cohesion: 1.00
Nodes (2): admin_permission_grants, users

## Knowledge Gaps
- **446 isolated node(s):** `categories`, `promos`, `settings`, `store_locations`, `users` (+441 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **Thin community `Community 64`** (1 nodes): `LogisticAggregator`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 73`** (2 nodes): `allowUnsignedWebhook()`, `PaymentGatewayManager`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 80`** (1 nodes): `TypingThrottle`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 88`** (1 nodes): `branch`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 93`** (2 nodes): `admin_permission_grants`, `users`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `db` connect `Community 37` to `Community 75`, `Community 42`, `Community 36`, `Community 58`, `Community 78`, `Community 62`, `Community 3`, `Community 10`, `Community 12`, `Community 52`, `Community 8`, `Community 22`, `Community 17`, `Community 27`, `Community 26`, `Community 28`, `Community 29`, `Community 11`, `Community 24`, `Community 1`, `Community 13`, `Community 35`, `Community 56`, `Community 5`, `Community 34`, `Community 71`, `Community 45`, `Community 39`, `Community 4`, `Community 43`, `Community 14`, `Community 6`, `Community 9`, `Community 55`, `Community 0`, `Community 2`, `Community 31`, `Community 38`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Why does `authMiddleware()` connect `Community 15` to `Community 42`, `Community 58`, `Community 10`, `Community 36`, `Community 27`, `Community 28`, `Community 47`, `Community 55`, `Community 11`, `Community 1`, `Community 35`, `Community 51`, `Community 56`, `Community 5`, `Community 34`, `Community 37`, `Community 13`, `Community 4`, `Community 0`, `Community 6`, `Community 9`, `Community 2`, `Community 16`, `Community 31`, `Community 33`?**
  _High betweenness centrality (0.013) - this node is a cross-community bridge._
- **Why does `TembusOnDemandProvider` connect `Community 48` to `Community 3`, `Community 25`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **What connects `categories`, `promos`, `settings` to the rest of the system?**
  _446 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05067920585161965 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05269497139415839 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06142410015649452 - nodes in this community are weakly interconnected._