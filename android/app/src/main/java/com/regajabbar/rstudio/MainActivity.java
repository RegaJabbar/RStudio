package com.regajabbar.rstudio;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(RStudioNativePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
