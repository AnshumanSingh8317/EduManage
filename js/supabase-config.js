
// =====================================
// EDUMANAGE - SUPABASE CONFIGURATION
// =====================================

(function () {
    // Check Supabase library
    if (!window.supabase) {
        console.error("❌ Supabase library not loaded!");
        window.supabaseClient = null;
        return;
    }

    // Supabase credentials
    const SUPABASE_URL =
        "https://cnsqcawhzfouuxgefnrc.supabase.co";

    const SUPABASE_PUBLISHABLE_KEY =
        "sb_publishable_POZ6vSg2VQp6Ad7XXrQ-vg_QJyB_Muz";

    try {
        // Create Supabase client
        window.supabaseClient = window.supabase.createClient(
            SUPABASE_URL,
            SUPABASE_PUBLISHABLE_KEY
        );

        console.log("✅ EduManage Supabase initialized!");

        // Test connection
        window.supabaseClient.auth.getSession()
            .then(({ data, error }) => {
                if (error) {
                    console.error("❌ Supabase error:", error.message);
                } else {
                    console.log("✅ Supabase client working!");
                }
            })
            .catch(error => {
                console.error("❌ Connection error:", error.message);
            });

    } catch (error) {
        window.supabaseClient = null;
        console.error("❌ Supabase initialization failed:", error);
    }
})();
