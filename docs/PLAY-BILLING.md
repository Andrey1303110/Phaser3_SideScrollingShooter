# Operation Daybreak on Android

The Android application ID is `com.game.invadersmustdie`. The one-time product `operation_daybreak` uses a single purchase option with ID `buy`. Manage regional prices in Play Console. The game displays Google Play's formatted local price. Do not consume this product.

The separate Android Studio project `InvadersMustDie2` contains `DaybreakBilling.java` and the WebView integration in `MainActivity.java`. Building the web project alone does not install the billing client. The packaged game uses the Android asset URL. Browser builds retain their existing free progression.

Google Play supplies ownership on startup, on return to the app and on manual restore. The client checks the package, product, purchase state and acknowledgement. It does not use a backend to verify tokens. A fresh launch without a response from Play can leave the DLC locked. Mission progress is stored separately on the device. Restoring ownership does not restore a deleted campaign save.

## Internal test checklist

Use a Google Play license tester and test payment methods. Internal track membership alone does not guarantee free purchases.

1. Check that the base campaign works without a store connection and that buying is unavailable before the last base mission is cleared.
2. Load a completed campaign with previous DLC progress and no purchase. Check the price in Ukrainian and English and verify that old progress cannot unlock missions.
3. Cancel checkout, decline a payment and try a pending test payment. None should grant access. A pending payment should prevent another checkout.
4. Complete a test payment. Check acknowledgement in Play Console and open the map at the previous mission.
5. Restart and restore with the same Play account. Confirm the player is never charged twice. Check that a refund with revocation removes access after a successful ownership refresh.
6. Test a second Play account and verify that the previous account's entitlement is not granted.

[Google Play Billing testing guide](https://developer.android.com/google/play/billing/test)
