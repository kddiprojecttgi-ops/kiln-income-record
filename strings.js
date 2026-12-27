/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const STRINGS = {
  appTitle: "ဝင်ငွေစာရင်း",
  dbStatusLabel: "Database status:",
  
  // Navigation & Actions
  addNewRecord: "မှတ်တမ်းသစ် ထည့်မည်",
  sqlSetupGuide: "Supabase SQL Setup",
  refresh: "အသစ်ပြန်လုပ်ရန်",
  searchPlaceholder: "မှတ်တမ်းများ ရှာဖွေရန် (အမှတ်စဉ်၊ မှတ်ချက်...)",
  
  // Dashboard Summary Cards
  summaryTotalRecords: "စုစုပေါင်း မှတ်တမ်း",
  summaryTotalCollect: "အသားတင်ဝင်ငွေ",

  // Form Fields & Labels
  formTitleAdd: "မှတ်တမ်းအသစ် ထည့်သွင်းခြင်း",
  formTitleEdit: "မှတ်တမ်း အချက်အလက် ပြင်ဆင်ခြင်း",
  toggleOpenForm: "ဖွင့်မည်",
  toggleCloseForm: "ပိတ်မည်",
  formClickToOpen: "စာရင်းအသစ် ထည့်သွင်းရန် ဖွင့်ပါ",
  recordNo: "အမှတ်စဉ်",
  startDatetime: "မီးတင် ရက်",
  endDatetime: "ဖိုပိတ် ရက်",
  limeStartDate: "ထုံးထုတ်ရက် မှ",
  limeEndDate: "ထိ",
  fan8Qty: "(၈)ဖန် စီးရေ",
  fan9Qty: "(၉)ဖန် စီးရေ",
  fan10Qty: "(၁၀)ဖန် စီးရေ",
  fan11Qty: "(၁၁)ဖန် စီးရေ",
  fan12Qty: "(၁၂)ဖန် စီးရေ",
  fan13Qty: "(၁၃)ဖန် စီးရေ",
  totalFanQty: "စုစုပေါင်း ဖန်",
  limeQuantity: "စုစုပေါင်း ထုံးစီးရေ",
  workerRate: "လုပ်သားခ",
  workerCalcQty: "လုပ်သားခတွက်ရန်စီးရေ",
  stoneRate: "ကျောက်ဖိုး",
  stoneQuantity: "ကျောက်စီးရေ",
  woodRate: "ထင်းဖိုး",
  woodQuantity: "ထင်းစီးရေ",
  furnaceFee: "အခြားကုန်ကျစရိတ် (ဖိုဆရာခအပါ)",
  limePrice: "ထုံးဈေး(၁ ဖန်)",
  exchangeRate: "ငွေလဲဈေး",
  kyatAmount: "ကျပ်ငွေ",
  note: "မှတ်ချက်",

  // Form Buttons
  saveButton: "သိမ်းဆည်းမည်",
  updateButton: "မှတ်တမ်း ပြင်ဆင်မည်",
  cancelButton: "ပယ်ဖျက်မည်",
  clearButton: "ရှင်းလင်းမည်",

  // Calculated Fields Labels
  calculatedWorker: "လုပ်သားခ (တွက်ချက်ပြီး)",
  calculatedStone: "ကျောက်ဖိုး (တွက်ချက်ပြီး)",
  calculatedWood: "ထင်းဖိုး (တွက်ချက်ပြီး)",
  calculatedTotalMmK: "စုစုပေါင်း ကုန်ကျငွေ (MMK)",
  calculatedLimePriceTBH: "ထုံးဖိုး (TBH)",
  calculatedCollectAmount: "Collect Amount (TBH)",

  // Card Labels & Actions
  viewDetails: "အသေးစိတ်ကြည့်ရန်",
  editRecord: "ပြင်ဆင်ရန်",
  deleteRecord: "ဖျက်ရန်",

  // Modals & Dialogs
  detailModalTitle: "မှတ်တမ်း အသေးစိတ် အချက်အလက်",
  deleteConfirmTitle: "မှတ်တမ်း ဖျက်ရန် အတည်ပြုခြင်း",
  deleteConfirmMsg: "ဤမှတ်တမ်းကို အမှန်တကယ် ဖျက်လိုပါသလား? ဖျက်ပြီးပါက ပြန်၍မရနိုင်ပါ။",
  close: "ပိတ်မည်",
  confirmDelete: "ဖျက်မည်",

  // Supabase Table Not Found Banner
  tableNotFoundTitle: "Supabase Database တွင် 'income_records' ဇယား မရှိသေးပါ",
  tableNotFoundDesc: "သင်၏ Supabase ပရောဂျက် (dpieotagixxxxsdwwxud) တွင် 'income_records' ဇယားကို မဖန်တီးရသေးပါ။ အောက်ပါ 'SQL Setup လမ်းညွှန်' ခလုတ်ကို နှိပ်ပြီး SQL script ကို Supabase SQL Editor တွင် Run ပေးပါ။ ထိုအတောအတွင်း ဒေတာများကို သင့် browser တွင် စမ်းသပ်ထည့်သွင်း အသုံးပြုနိုင်ပါသည်။",
  openSqlGuideBtn: "SQL Setup လမ်းညွှန် ဖွင့်ရန်",

  // SQL Setup Modal
  sqlModalTitle: "Supabase SQL Setup & Configuration",
  sqlModalDesc: "Supabase Dashboard (https://supabase.com/dashboard) သို့ သွား၍ SQL Editor တွင် အောက်ပါ SQL ကို ထည့်သွင်းပြီး 'RUN' ခလုတ်ကို နှိပ်ပါ-",
  copySql: "SQL Script အားလုံး ကူးယူမည်",
  sqlCopied: "SQL Script ကို ကူးယူပြီးပါပြီ! Supabase SQL Editor တွင် Run ပါ။",

  // Toasts & Messages
  successSave: "မှတ်တမ်းကို အောင်မြင်စွာ သိမ်းဆည်းပြီးပါပြီ။",
  successSaveLocal: "မှတ်တမ်းကို browser တွင် သိမ်းဆည်းပြီးပါပြီ (Supabase တွင် income_records ဇယားဖန်တီးပြီးပါက အလိုအလျောက် sync လုပ်ပါမည်)။",
  successUpdate: "မှတ်တမ်းကို အောင်မြင်စွာ ပြင်ဆင်ပြီးပါပြီ။",
  successDelete: "မှတ်တမ်းကို အောင်မြင်စွာ ဖျက်လိုက်ပါပြီ။",
  errorGeneric: "မှားယွင်းမှု ရှိနေပါသည်။ ကျေးဇူးပြု၍ ထပ်မံကြိုးစားပါ။",
  noRecords: "မှတ်တမ်း မရှိသေးပါ။ အထက်ပါဖောင်တွင် မှတ်တမ်းသစ် ထည့်သွင်းပါ။",
  
  // Connection Status
  supabaseConnected: "Supabase Connected",
  supabaseTableMissing: "Supabase ဇယားမရှိသေးပါ (Local မုဒ်ဖြင့် အလုပ်လုပ်နေသည်)",

  // PWA Install & Offline UI
  installApp: "App ထည့်သွင်းမည်",
  installOnIOS: "Home Screen ထည့်ရန်",
  iosInstallTitle: "iPhone / iPad တွင် ထည့်သွင်းနည်း",
  iosInstallStep1: "Safari အောက်ခြေ (သို့) အပေါ်ဘက်ရှိ Share ခလုတ်ကို နှိပ်ပါ။",
  iosInstallStep2: "အောက်သို့ဆွဲချပြီး 'Add to Home Screen' ကို ရွေးချယ်ပါ။",
  offlineBanner: "အင်တာနက် ချိတ်ဆက်မှု ပြတ်တောက်နေပါသည် (Offline Mode)",

  // JSON Backup & Restore
  backupRestoreBtn: "Backup / Restore",
  backupModalTitle: "JSON Backup & Restore",
  backupSectionTitle: "ဒေတာ Backup သိမ်းဆည်းရန်",
  backupSectionDesc: "လက်ရှိ ဝင်ငွေမှတ်တမ်းအားလုံးကို JSON ဖိုင်အဖြစ် ဒေါင်းလုဒ်ဆွဲ၍ သိမ်းဆည်းထားနိုင်ပါသည်။",
  backupCountLabel: "လက်ရှိ မှတ်တမ်း အရေအတွက်:",
  backupDownloadBtn: "JSON Backup ဒေါင်းလုဒ်ဆွဲမည်",
  backupSuccess: "JSON Backup ဖိုင်ကို အောင်မြင်စွာ ဒေါင်းလုဒ်ဆွဲပြီးပါပြီ။",
  backupNoRecords: "Backup လုပ်ရန် မှတ်တမ်း မရှိသေးပါ။",
  restoreSectionTitle: "ဒေတာ Restore ပြန်လည်ထည့်သွင်းရန်",
  restoreSectionDesc: "သိမ်းဆည်းထားသော JSON Backup ဖိုင်ကို ရွေးချယ်ပြီး ဒေတာများ ပြန်လည်ထည့်သွင်းနိုင်ပါသည်။",
  restoreModeLabel: "Restore ပြုလုပ်မည့် ပုံစံ",
  restoreModeMerge: "ပေါင်းထည့် / အပ်ဒိတ် (Merge)",
  restoreModeMergeDesc: "လက်ရှိမှတ်တမ်းများကို မဖျက်ဘဲ အသစ်များထည့်၍ အမှတ်စဉ်တူများကို အပ်ဒိတ်လုပ်မည်။",
  restoreModeReplace: "အားလုံးအစားထိုးမည် (Replace All)",
  restoreModeReplaceDesc: "လက်ရှိမှတ်တမ်းအားလုံးကို ဖျက်ပြီး Backup ဖိုင်ထဲမှ ဒေတာများဖြင့် အစားထိုးမည်။",
  restoreSelectFile: "JSON ဖိုင် ရွေးချယ်ရန်",
  restoreRunBtn: "Restore ပြုလုပ်မည်",
  restoreRunningBtn: "Restore လုပ်နေပါသည်...",
  restoreInvalidFile: "JSON ဖိုင် ပုံစံ မှားယွင်းနေပါသည်။ မှန်ကန်သော Backup ဖိုင်ကို ရွေးချယ်ပါ။",
  restoreEmptyFile: "ရွေးချယ်ထားသော ဖိုင်ထဲတွင် မှန်ကန်သည့် မှတ်တမ်း မရှိပါ။",
  restoreSuccess: "မှတ်တမ်း {count} ခုကို အောင်မြင်စွာ Restore ပြုလုပ်ပြီးပါပြီ။",
  restoreSuccessLocal: "မှတ်တမ်း {count} ခုကို Browser (Local မုဒ်) တွင် အောင်မြင်စွာ Restore ပြုလုပ်ပြီးပါပြီ။",
  restoreError: "Restore ပြုလုပ်ရာတွင် မှားယွင်းမှု ရှိနေပါသည်။ ကျေးဇူးပြု၍ ထပ်မံကြိုးစားပါ။",
  restoreFileTooLarge: "ဖိုင်အရွယ်အစား ကြီးမားနေပါသည်။ 10 MB ထက်မကျော်သော JSON ဖိုင်ကို ရွေးချယ်ပါ။",
  reloadingTitle: "စာရင်းများ ပြန်လည်ရယူနေပါသည်...",
  reloadingDone: "ပြီးဆုံးပါပြီ!",
  refreshSuccess: "စာရင်းများ အသစ်ပြန်လည် ရယူပြီးပါပြီ။",
  copyError: "ကူးယူ၍ မရနိုင်ပါ။ ကျေးဇူးပြု၍ ကိုယ်တိုင် select လုပ်ပြီး ကူးယူပါ။",

  // SQL Script
  sqlScriptContent: `-- ========================================================
-- SUPABASE POSTGRESQL SETUP SCRIPT FOR INCOME RECORDS
-- Run this in Supabase Dashboard -> SQL Editor -> New query -> Run
-- ========================================================

-- 1. Create table income_records
CREATE TABLE IF NOT EXISTS public.income_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    record_no BIGINT NOT NULL,
    start_datetime TIMESTAMPTZ,
    end_datetime TIMESTAMPTZ,
    lime_start_date DATE,
    lime_end_date DATE,
    fan_8_qty NUMERIC DEFAULT 0,
    fan_9_qty NUMERIC DEFAULT 0,
    fan_10_qty NUMERIC DEFAULT 0,
    fan_11_qty NUMERIC DEFAULT 0,
    fan_12_qty NUMERIC DEFAULT 0,
    fan_13_qty NUMERIC DEFAULT 0,
    lime_quantity NUMERIC DEFAULT 0,
    worker_rate NUMERIC DEFAULT 0,
    worker_calc_qty NUMERIC DEFAULT 0,
    stone_rate NUMERIC DEFAULT 0,
    stone_quantity NUMERIC DEFAULT 0,
    wood_rate NUMERIC DEFAULT 0,
    wood_quantity NUMERIC DEFAULT 0,
    furnace_fee NUMERIC DEFAULT 0,
    lime_price NUMERIC DEFAULT 0,
    exchange_rate NUMERIC DEFAULT 0,
    kyat_amount NUMERIC,
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add columns if table already exists
ALTER TABLE public.income_records ADD COLUMN IF NOT EXISTS fan_8_qty NUMERIC DEFAULT 0;
ALTER TABLE public.income_records ADD COLUMN IF NOT EXISTS fan_9_qty NUMERIC DEFAULT 0;
ALTER TABLE public.income_records ADD COLUMN IF NOT EXISTS fan_10_qty NUMERIC DEFAULT 0;
ALTER TABLE public.income_records ADD COLUMN IF NOT EXISTS fan_11_qty NUMERIC DEFAULT 0;
ALTER TABLE public.income_records ADD COLUMN IF NOT EXISTS fan_12_qty NUMERIC DEFAULT 0;
ALTER TABLE public.income_records ADD COLUMN IF NOT EXISTS fan_13_qty NUMERIC DEFAULT 0;
ALTER TABLE public.income_records ADD COLUMN IF NOT EXISTS worker_calc_qty NUMERIC DEFAULT 0;

-- 2. Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_income_records_record_no ON public.income_records(record_no);
CREATE INDEX IF NOT EXISTS idx_income_records_created_at ON public.income_records(created_at DESC);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.income_records ENABLE ROW LEVEL SECURITY;

-- 4. Enable public read and write access for anon & authenticated users
DROP POLICY IF EXISTS "Enable all access for anon" ON public.income_records;
CREATE POLICY "Enable all access for anon" 
ON public.income_records 
FOR ALL 
TO anon, authenticated
USING (true) 
WITH CHECK (true);

-- 5. Grant permissions to anon and authenticated roles
GRANT ALL ON TABLE public.income_records TO anon;
GRANT ALL ON TABLE public.income_records TO authenticated;
GRANT ALL ON TABLE public.income_records TO service_role;
`
};
