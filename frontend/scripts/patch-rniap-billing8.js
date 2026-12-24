// Automatically patches react-native-iap@13.0.4 Android Kotlin module for Play Billing Library 8.0.0+
const fs = require('fs');
const path = require('path');

const target = path.join(
  __dirname,
  '..',
  'node_modules',
  'react-native-iap',
  'android',
  'src',
  'play',
  'java',
  'com',
  'dooboolab',
  'rniap',
  'RNIapModule.kt'
);

if (!fs.existsSync(target)) {
  process.exit(0);
}

let src = fs.readFileSync(target, 'utf8');
if (src.includes('PendingPurchasesParams')) {
  console.log('[patch-rniap-billing8] Already patched for Billing Library 8.0.0');
  process.exit(0);
}

src = src
  .replace(
    'import com.android.billingclient.api.ProductDetails\nimport com.android.billingclient.api.Purchase\nimport com.android.billingclient.api.PurchaseHistoryRecord\nimport com.android.billingclient.api.PurchasesUpdatedListener\nimport com.android.billingclient.api.QueryProductDetailsParams\nimport com.android.billingclient.api.QueryPurchaseHistoryParams\nimport com.android.billingclient.api.QueryPurchasesParams',
    'import com.android.billingclient.api.PendingPurchasesParams\nimport com.android.billingclient.api.ProductDetails\nimport com.android.billingclient.api.Purchase\nimport com.android.billingclient.api.PurchasesUpdatedListener\nimport com.android.billingclient.api.QueryProductDetailsParams\nimport com.android.billingclient.api.QueryPurchasesParams'
  )
  .replace(
    'private val builder: BillingClient.Builder = BillingClient.newBuilder(reactContext).enablePendingPurchases(),',
    'private val builder: BillingClient.Builder = BillingClient.newBuilder(reactContext).enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()),'
  )
  .replace(
    'billingClient.queryProductDetailsAsync(params) { billingResult, skuDetailsList ->\n                if (!isValidResult(billingResult, promise)) return@queryProductDetailsAsync\n\n                val items = Arguments.createArray()\n                for (skuDetails in skuDetailsList) {',
    'billingClient.queryProductDetailsAsync(params) { billingResult, queryProductDetailsResult ->\n                if (!isValidResult(billingResult, promise)) return@queryProductDetailsAsync\n\n                val items = Arguments.createArray()\n                for (skuDetails in queryProductDetailsResult.productDetailsList) {'
  );

src = src.replace(
  /@ReactMethod\s+fun getPurchaseHistoryByType\([\s\S]*?promise\.safeResolve\(items\)\s+\}\s+\}\s+\}/,
  '@ReactMethod\n    fun getPurchaseHistoryByType(\n        type: String,\n        promise: Promise,\n    ) {\n        promise.safeResolve(Arguments.createArray())\n    }'
);

fs.writeFileSync(target, src, 'utf8');
console.log('[patch-rniap-billing8] Patched RNIapModule.kt for Play Billing Library 8.0.0');
