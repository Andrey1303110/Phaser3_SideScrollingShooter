package com.game.invadersmustdie;

import android.app.Activity;
import android.content.res.Configuration;
import android.hardware.input.InputManager;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.webkit.WebSettings;
import android.webkit.WebView;

// Keys are intercepted before WebView can consume D-pad navigation or scroll the page.
public abstract class TvActivity extends Activity implements InputManager.InputDeviceListener {
    private boolean television;

    protected void configureTv(WebView view) {
        television = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_TYPE_MASK)
                == Configuration.UI_MODE_TYPE_TELEVISION
                || getPackageManager().hasSystemFeature("android.software.leanback");
        if (!television) return;
        WebSettings settings = view.getSettings();
        settings.setUserAgentString(settings.getUserAgentString() + " InvadersTV/1");
        settings.setMediaPlaybackRequiresUserGesture(false);
        view.setFocusableInTouchMode(true);
        view.requestFocus();
    }

    private void send(String detail) {
        WebView view = findViewById(R.id.webview);
        if (view != null && "file:///android_asset/www/index.html".equals(view.getUrl())) {
            view.evaluateJavascript("window.dispatchEvent(new CustomEvent('tv-input',{detail:{"
                    + detail + "}}))", null);
        }
    }

    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        if (!television) return super.dispatchKeyEvent(event);
        String key;
        switch (event.getKeyCode()) {
            case KeyEvent.KEYCODE_DPAD_UP: key = "up"; break;
            case KeyEvent.KEYCODE_DPAD_DOWN: key = "down"; break;
            case KeyEvent.KEYCODE_DPAD_LEFT: key = "left"; break;
            case KeyEvent.KEYCODE_DPAD_RIGHT: key = "right"; break;
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_BUTTON_A: key = "select"; break;
            case KeyEvent.KEYCODE_BUTTON_X: key = "skip"; break;
            case KeyEvent.KEYCODE_BUTTON_START:
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: key = "pause"; break;
            case KeyEvent.KEYCODE_BUTTON_B:
                if (event.getAction() == KeyEvent.ACTION_UP && !event.isCanceled()) onBackPressed();
                return true;
            default: return super.dispatchKeyEvent(event);
        }
        boolean down = event.getAction() == KeyEvent.ACTION_DOWN;
        if ((down && event.getRepeatCount() == 0) || event.getAction() == KeyEvent.ACTION_UP) {
            send("key:'" + key + "',pressed:" + down);
        }
        return true;
    }

    @Override public boolean dispatchGenericMotionEvent(MotionEvent event) {
        if (television && event.isFromSource(InputDevice.SOURCE_CLASS_JOYSTICK)
                && event.getAction() == MotionEvent.ACTION_MOVE) {
            float x = event.getAxisValue(MotionEvent.AXIS_HAT_X);
            float y = event.getAxisValue(MotionEvent.AXIS_HAT_Y);
            if (x == 0 && y == 0) {
                x = event.getAxisValue(MotionEvent.AXIS_X);
                y = event.getAxisValue(MotionEvent.AXIS_Y);
            }
            send("x:" + x + ",y:" + y);
            return true;
        }
        return super.dispatchGenericMotionEvent(event);
    }

    @Override protected void onResume() {
        super.onResume();
        if (television) getSystemService(InputManager.class).registerInputDeviceListener(this, null);
    }

    @Override protected void onPause() {
        if (television) getSystemService(InputManager.class).unregisterInputDeviceListener(this);
        super.onPause();
    }

    @Override public void onInputDeviceRemoved(int id) { send("reset:true"); }
    @Override public void onInputDeviceAdded(int id) {}
    @Override public void onInputDeviceChanged(int id) {}
}
