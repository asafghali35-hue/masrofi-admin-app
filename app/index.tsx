import { AdminNewsTickerCard } from "@/components/AdminNewsTickerCard";
import { AdminOtaManager } from "@/components/AdminOtaManager";
        import { AdminPasswordGate } from "@/components/AdminPasswordGate";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { ScreenContainer } from "@/components/screen-container";

type User = {
  id: number;
  username?: string | null;
  name?: string | null;
  familyName?: string | null;
  email?: string | null;
  accountStatus?: string;
};
type Activation = {
  id: number;
  userId: number;
  durationDays: number;
  status: string;
  requestedAt: string;
  username?: string | null;
  email?: string | null;
  name?: string | null;
  familyName?: string | null;
};
type Reset = {
  requestId: number;
  requestedAt: string;
  expiresAt: string;
  resetCode: string;
  user: User | null;
};
type DeviceRequest = {
  requestId: number;
  userId: number;
  deviceId: string;
  requestedAt: string;
  user: User | null;
};

function getApiBaseUrl() {
  const configured = process.env.EXPO_PUBLIC_API_BASE_URL ?? "";
  if (configured) return configured.replace(/\/$/, "");
  const hostUri = Constants.expoConfig?.hostUri;
  if (Platform.OS !== "web" && hostUri)
    return `http://${hostUri.split(":")[0]}:3000`;
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const { protocol, hostname } = window.location;
    const apiHostname = hostname.replace(/^\d+-/, "3000-");
    if (apiHostname !== hostname) return `${protocol}//${apiHostname}`;
  }
  return "https://masrofi-admin-new.onrender.com";
}

async function trpc(
  path: string,
  input?: unknown,
  method: "query" | "mutation" = "query",
) {
  const apiBase = getApiBaseUrl();
  if (!apiBase) throw new Error("لم يتم إعداد رابط خادم API في تطبيق الإدارة");
  const query =
    method === "query" && input !== undefined
      ? `?input=${encodeURIComponent(JSON.stringify({ json: input }))}`
      : "";
  const response = await fetch(`${apiBase}/api/trpc/${path}${query}`, {
    method: method === "mutation" ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body:
      method === "mutation" ? JSON.stringify({ json: input ?? {} }) : undefined,
  });
  const body = await response.json();
  if (!response.ok || body.error)
    throw new Error(
      body.error?.json?.message ?? body.error?.message ?? "فشل طلب الخادم",
    );
  return body.result?.data?.json ?? body.result?.data;
}
function formatDate(value: string) {
  return new Date(value).toLocaleString("ar-LB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function AdminEdition() {
  const [signedIn, setSignedIn] = useState(true);
  const [adminPageTab, setAdminPageTab] = useState<"requests" | "subscribers">("requests");
  const [subSearch, setSubSearch] = useState("");
  const [subFilter, setSubFilter] = useState<"all" | "active" | "expired">("all");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [activationRequests, setActivationRequests] = useState<Activation[]>(
    [],
  );
  const [resetRequests, setResetRequests] = useState<Reset[]>([]);
  const [deviceRequests, setDeviceRequests] = useState<DeviceRequest[]>([]);
  const [duration, setDuration] = useState("30");
  const [selected, setSelected] = useState<Activation | null>(null);
  const [loading, setLoading] = useState(true);
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [renewTarget, setRenewTarget] = useState<any | null>(null);
  const [detailTarget, setDetailTarget] = useState<any | null>(null);
  const [renewDays, setRenewDays] = useState("30");
  const [renewLifetime, setRenewLifetime] = useState(true);
  const [renewStack, setRenewStack] = useState(true);
  async function refresh() {
    setLoading(true);
    try {
      const [activation, resets, devices, usersRes] = await Promise.all([
        trpc("admin.pendingRequests"),
        trpc("admin.pendingPasswordResetRequests"),
        trpc("admin.pendingDeviceRequests"),
        trpc("admin.listUsers").catch(() => ({ users: [] })),
      ]);
      setActivationRequests(activation ?? []);
      setResetRequests(resets ?? []);
      setDeviceRequests(devices ?? []);
      const actArr = Array.isArray(activation) ? activation : [];
      const resArr = Array.isArray(resets) ? resets : [];
      const devArr = Array.isArray(devices) ? devices : [];
      const usrArr = Array.isArray(usersRes?.users) ? usersRes.users : [];
      const mergedMap = new Map<string, any>();
      for (const item of [...actArr, ...resArr, ...devArr]) {
        const uname = String(item?.username || item?.userInfo?.username || "").trim().toLowerCase();
        if (!uname) continue;
        const info = { ...(item?.userInfo || {}), ...item };
        delete info.password;
        delete info.confirmPassword;
        mergedMap.set(uname, {
          ...info,
          userId: item?.userId || item?.id || uname,
          username: uname,
          fullName: info.fullName || [info.firstName, info.lastName, info.name, info.familyName].filter(Boolean).join(" ").trim() || uname,
          status: item?.status || "pending",
        });
      }
      for (const u of usrArr) {
        const uname = String(u?.username || "").trim().toLowerCase();
        if (!uname) continue;
        const prev = mergedMap.get(uname) || {};
        const cleanU = { ...prev, ...u };
        delete cleanU.password;
        mergedMap.set(uname, {
          ...cleanU,
          userId: u?.userId || u?.id || prev.userId || uname,
          username: uname,
          fullName: cleanU.fullName || [cleanU.firstName, cleanU.lastName, cleanU.name, cleanU.familyName].filter(Boolean).join(" ").trim() || uname,
        });
      }
      setSubscribers(Array.from(mergedMap.values()));
    } catch (e: any) {
      Alert.alert("تعذر تحميل الطلبات", e.message);
    } finally {
      setLoading(false);
    }
  }
  async function managerLogin() {
    setLoading(true);
    try {
      await trpc(
        "auth.login",
        { username, password, deviceId: "masrofi-admin" },
        "mutation",
      );
      setSignedIn(true);
      await refresh();
    } catch (e: any) {
      Alert.alert("تعذر الدخول", e.message);
    } finally {
      setLoading(false);
    }
  }
  async function copyCode(code: string) {
    await Clipboard.setStringAsync(code);
    Alert.alert("تم النسخ", "تم نسخ الكود إلى الحافظة.");
  }
  async function shareCode(code: string, title: string) {
    await Share.share({ message: `${title}\n${code}` });
  }
  async function activate() {
    if (!selected) return;
    try {
      const result = await trpc(
        "admin.activate",
        {
          userId: selected.userId || selected.id || selected.username,
          requestId: selected.requestId || selected.id,
          username: selected.username,
          durationDays: Number(duration),
          permissions: ["*"],
        },
        "mutation",
      );
      await copyCode(result.activationCode);
      Alert.alert("تم التفعيل", "تم إصدار كود التفعيل ونسخه.");
      setSelected(null);
      await refresh();
    } catch (e: any) {
      Alert.alert("تعذر التفعيل", e.message);
    }
  }
  async function approveRecovery(requestId: number) {
    try {
      await trpc(
        "admin.approvePasswordResetRequest",
        { requestId },
        "mutation",
      );
      await refresh();
      Alert.alert(
        "تم تفعيل رمز الاستعادة",
        "يمكن للمستخدم الآن إدخال الرمز وتعيين كلمة مرور جديدة.",
      );
    } catch (e: any) {
      Alert.alert("تعذر تفعيل الرمز", e.message);
    }
  }
  async function dismissRecovery(requestId: number) {
    try {
      await trpc("admin.rejectPasswordResetRequest", { requestId }, "mutation");
      await refresh();
    } catch (e: any) {
      Alert.alert("تعذر حذف الطلب", e.message);
    }
  }
  async function approveDevice(item: DeviceRequest) {
    try {
      const result = await trpc(
        "admin.approveDeviceRequest",
        {
          requestId: item.requestId,
          userId: item.userId,
          deviceId: item.deviceId,
          permissions: ["*"],
        },
        "mutation",
      );
      await copyCode(result.approvalCode);
      Alert.alert(
        "تم اعتماد الهاتف",
        "تم إنشاء كود اعتماد الهاتف الجديد ونسخه.",
      );
      await refresh();
    } catch (e: any) {
      Alert.alert("تعذر اعتماد الهاتف", e.message);
    }
  }
  async function handleRenewSubscription() {
    if (!renewTarget) return;
    try {
      setLoading(true);
      const res = await trpc(
        "admin.renewSubscription",
        {
          userId: renewTarget.id,
          username: renewTarget.username,
          days: Number(renewDays || 30),
          lifetime: renewLifetime,
          stack: renewStack,
        },
        "mutation",
      );
      setRenewTarget(null);
      Alert.alert("تم بنجاح", res?.message || "تم تجديد الاشتراك بنجاح");
      await refresh();
    } catch (e: any) {
      Alert.alert("تعذر تجديد الاشتراك", e.message);
    } finally {
      setLoading(false);
    }
  }

  async function rejectDevice(requestId: number) {
    try {
      await trpc("admin.rejectDeviceRequest", { requestId }, "mutation");
      await refresh();
    } catch (e: any) {
      Alert.alert("تعذر حذف الطلب", e.message);
    }
  }
  async function dismissActivation(requestId: number) {
    try {
      await trpc("admin.rejectActivationRequest", { requestId }, "mutation");
      await refresh();
    } catch (e: any) {
      Alert.alert("تعذر حذف الإشعار", e.message);
    }
  }
  if (!signedIn)
    return (
<ScreenContainer
        containerClassName="bg-[#173D32]"
        safeAreaClassName="bg-[#173D32]"
      >
        <View style={styles.login}>
          <View style={styles.logo}>
            <MaterialIcons
              name="admin-panel-settings"
              size={38}
              color="#287B5B"
            />
          </View>
          <Text style={styles.loginTitle}>إدارة تطبيق حساباتي</Text>
          <Text style={styles.loginHint}>
            تسجيل دخول المدير عبر خادم حساباتي
          </Text>
          <TextInput
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            style={styles.loginInput}
            placeholder="اسم المستخدم"
            placeholderTextColor="#A7C4B6"
            textAlign="right"
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={styles.loginInput}
            placeholder="كلمة المرور"
            placeholderTextColor="#A7C4B6"
            textAlign="right"
          />
          <Pressable
            onPress={managerLogin}
            disabled={loading}
            style={styles.primary}
          >
            <Text style={styles.primaryText}>
              {loading ? "يرجى الانتظار..." : "دخول المدير"}
            </Text>
          </Pressable>
        </View>
      </ScreenContainer>
    );
  return (
    <AdminPasswordGate>
      <ScreenContainer
      containerClassName="bg-[#F4F3FA]"
      safeAreaClassName="bg-[#F4F3FA]"
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>powersol · لوحة محمية</Text>
            <Text style={styles.title}>إدارة تطبيق حساباتي</Text>
          </View>
          <Pressable onPress={() => setSignedIn(false)}>
            <MaterialIcons name="logout" size={22} color="#C95F52" />
          </Pressable>
        </View>
        <Pressable onPress={refresh} style={styles.refresh}>
          <Text style={styles.refreshText}>
            {loading ? "جارٍ التحميل..." : "تحديث الطلبات"}
          </Text>
        </Pressable>
        <View style={{ flexDirection: "row-reverse", gap: 8, marginBottom: 14, backgroundColor: "#10211B", padding: 6, borderRadius: 14, borderWidth: 1, borderColor: "#224035" }}>
          <Pressable
            onPress={() => setAdminPageTab("requests")}
            style={{ flex: 1, paddingVertical: 11, borderRadius: 10, backgroundColor: adminPageTab === "requests" ? "#1F7A54" : "transparent", alignItems: "center" }}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 14, fontWeight: "800" }}>
              الطلبات المعلقة ({activationRequests.length + resetRequests.length + deviceRequests.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setAdminPageTab("subscribers")}
            style={{ flex: 1, paddingVertical: 11, borderRadius: 10, backgroundColor: adminPageTab === "subscribers" ? "#1F7A54" : "transparent", alignItems: "center" }}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 14, fontWeight: "800" }}>
              المشتركون ({subscribers.length})
            </Text>
          </Pressable>
        </View>

        {adminPageTab === "requests" && (
          <>
            <AdminNewsTickerCard serverBase="https://masrofi-admin-new.onrender.com" />
            <AdminOtaManager serverBase="https://masrofi-admin-new.onrender.com" />
        <Section title="طلبات التفعيل">
          <Text style={styles.count}>{activationRequests.length} طلب</Text>
          {activationRequests.length === 0 ? (
            <Text style={styles.empty}>لا توجد طلبات تفعيل معلقة</Text>
          ) : (
            activationRequests.map((item) => (
              <View key={item.id} style={styles.row}>
                <View style={styles.rowCopy}>
                  <Text style={styles.rowTitle}>
                    {item.username || item.email || "مستخدم"}
                  </Text>
                  <Text style={styles.meta}>
                    {item.name || ""} {item.familyName || ""} ·{" "}
                    {item.email || "بلا بريد"}
                  </Text>
                  <Text style={styles.meta}>
                    المدة: {item.durationDays} يومًا ·{" "}
                    {formatDate(item.requestedAt)}
                  </Text>
                </View>
                <Pressable onPress={() => setSelected(item)}>
                  <Text style={styles.rowAction}>فتح</Text>
                </Pressable>
                <Pressable onPress={() => dismissActivation(item.id)}>
                  <Text style={styles.reject}>مسح</Text>
                </Pressable>
              </View>
            ))
          )}
        </Section>
        <Section title="طلبات استعادة الحساب وكلمة المرور">
          <Text style={styles.count}>{resetRequests.length} طلب</Text>
          {resetRequests.length === 0 ? (
            <Text style={styles.empty}>لا توجد طلبات استعادة معلقة</Text>
          ) : (
            resetRequests.map((item) => (
              <View key={item.requestId} style={styles.cardRow}>
                <View style={styles.codeBox}>
                  <Text style={styles.codeLabel}>رمز الاستعادة</Text>
                  <Text selectable style={styles.code}>
                    {item.resetCode}
                  </Text>
                  <Text style={styles.meta}>
                    ينتهي: {formatDate(item.expiresAt)}
                  </Text>
                  <Text style={styles.meta}>
                    الطلب: {formatDate(item.requestedAt)}
                  </Text>
                </View>
                <View style={styles.rowCopy}>
                  <Text style={styles.rowTitle}>
                    {item.user?.username || item.user?.email || "مستخدم"}
                  </Text>
                  <Text style={styles.meta}>
                    {item.user?.name || ""} {item.user?.familyName || ""}
                  </Text>
                  <View style={styles.actionRow}>
                    <SmallButton
                      label="نسخ"
                      onPress={() => copyCode(item.resetCode)}
                    />
                    <SmallButton
                      label="مشاركة"
                      onPress={() =>
                        shareCode(item.resetCode, "كود استعادة حساباتي")
                      }
                    />
                    <SmallButton
                      label="تفعيل"
                      onPress={() => approveRecovery(item.requestId)}
                    />
                    <SmallButton
                      label="مسح"
                      danger
                      onPress={() => dismissRecovery(item.requestId)}
                    />
                  </View>
                </View>
              </View>
            ))
          )}
        </Section>
        <Section title="طلبات اعتماد هاتف جديد">
          <Text style={styles.count}>{deviceRequests.length} طلب</Text>
          {deviceRequests.length === 0 ? (
            <Text style={styles.empty}>لا توجد طلبات هواتف جديدة</Text>
          ) : (
            deviceRequests.map((item) => (
              <View key={item.requestId} style={styles.cardRow}>
                <View style={styles.rowCopy}>
                  <Text style={styles.rowTitle}>
                    {item.user?.username || item.user?.email || "مستخدم"}
                  </Text>
                  <Text style={styles.meta}>
                    الهاتف المرسل: {item.deviceId}
                  </Text>
                  <Text style={styles.meta}>
                    وقت الطلب: {formatDate(item.requestedAt)}
                  </Text>
                  <Text style={styles.meta}>
                    {item.user?.name || ""} {item.user?.familyName || ""}
                  </Text>
                  <View style={styles.actionRow}>
                    <SmallButton
                      label="اعتماد وإصدار كود"
                      onPress={() => approveDevice(item)}
                    />
                    <SmallButton
                      label="مسح"
                      danger
                      onPress={() => rejectDevice(item.requestId)}
                    />
                  </View>
                </View>
              </View>
            ))
          )}
        </Section>

                  </>
        )}

        {adminPageTab === "subscribers" && (
          <>
            <View style={{ backgroundColor: "#13261F", borderRadius: 14, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: "#244438" }}>
              <TextInput
                value={subSearch}
                onChangeText={setSubSearch}
                placeholder="ابحث بالاسم، اسم المستخدم، الهاتف، أو البريد..."
                placeholderTextColor="#7D968D"
                style={{ backgroundColor: "#0B1612", color: "#FFFFFF", borderWidth: 1, borderColor: "#2C5244", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, textAlign: "right", marginBottom: 10 }}
              />
              <View style={{ flexDirection: "row-reverse", gap: 6 }}>
                {[
                  { id: "all", label: "الكل" },
                  { id: "active", label: "نشط" },
                  { id: "expired", label: "بانتظار التفعيل / منتهي" },
                ].map((f) => (
                  <Pressable
                    key={f.id}
                    onPress={() => setSubFilter(f.id as any)}
                    style={{ flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: subFilter === f.id ? "#1F7A54" : "#0B1612", borderWidth: 1, borderColor: subFilter === f.id ? "#2EA372" : "#224035", alignItems: "center" }}
                  >
                    <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>{f.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <Section title={`المشتركون الفاعلون وإدارة الاشتراكات (${subscribers.length})`}>
          {subscribers.length === 0 ? (
            <Text style={styles.meta}>لا يوجد مشتركون مسجلون بعد.</Text>
          ) : (
            subscribers.filter((u) => {
              const q = subSearch.trim().toLowerCase();
              const isAct = u.isLifetime || u.status === "active";
              if (subFilter === "active" && !isAct) return false;
              if (subFilter === "expired" && isAct) return false;
              if (!q) return true;
              const hay = [u.username, u.fullName, u.firstName, u.familyName, u.phone, u.email].filter(Boolean).join(" ").toLowerCase();
              return hay.includes(q);
            }).map((u) => (
              <View key={String(u.id || u.username)} style={styles.card}>
                <Text style={styles.modalTitle}>
                  {[u.firstName, u.familyName].filter(Boolean).join(" ").trim() || u.fullName || u.username} (@{u.username}) {(u.deviceCount || 1) >= 2 ? " • 📱📱 هاتفين" : " • 📱 هاتف واحد"} ({u.username})
                </Text>
                {u.phone ? <Text style={styles.meta}>الهاتف: {u.phone}</Text> : null}
                <Text style={styles.meta}>
                  الحالة:{" "}
                  {u.isLifetime
                    ? "مفتوح مدى الحياة"
                    : u.status === "active"
                      ? `نشط — متبقي ${u.remainingDays ?? 0} يوم`
                      : "بانتظار التفعيل"}
                </Text>
                {u.expiresAt && !u.isLifetime ? (
                  <Text style={styles.meta}>
                    ينتهي في: {new Date(u.expiresAt).toLocaleDateString("ar-LB")}
                  </Text>
                ) : null}
                <View style={[styles.row, { gap: 8, flexWrap: "wrap" }]}>
                  <SmallButton
                    label="التفاصيل الكاملة"
                    onPress={() => setDetailTarget(u)}
                  />
                  <SmallButton
                    label="تجديد / تمديد الاشتراك"
                    onPress={() => {
                      setRenewTarget(u);
                      setRenewDays("30");
                      setRenewLifetime(false);
                      setRenewStack(true);
                    }}
                  />
                </View>
              </View>
            ))
          )}
        </Section>
        <Text style={{ textAlign: "center", color: "#A3B8B0", fontSize: 13, fontWeight: "700", marginTop: 18, marginBottom: 10 }}>تصميم : ابو محمد دهيني</Text>
                </>
        )}
      </ScrollView>
      {detailTarget && (
        <View style={styles.modal}>
          <Text style={styles.modalTitle}>بطاقة تفاصيل المشترك</Text>
          <Text style={styles.meta}>رقم المشترك (ID): {detailTarget.id}</Text>
          <Text style={styles.meta}>الاسم الكامل: {detailTarget.fullName || "غير محدد"}</Text>
          <Text style={styles.meta}>اسم المستخدم: {detailTarget.username}</Text>
          <Text style={styles.meta}>البريد الإلكتروني: {detailTarget.email || "بلا بريد"}</Text>
          <Text style={styles.meta}>رقم الهاتف: {detailTarget.phone || "غير مسجل"}</Text>
          <Text style={styles.meta}>معرف الجهاز المعتمد: {detailTarget.deviceId || "غير مقيد بجهاز"}</Text>
          {detailTarget.createdAt ? (
            <Text style={styles.meta}>
              تاريخ التسجيل: {new Date(detailTarget.createdAt).toLocaleString("ar-LB")}
            </Text>
          ) : null}
          <Text style={styles.meta}>
            حالة الاشتراك:{" "}
            {detailTarget.isLifetime
              ? "مفتوح مدى الحياة"
              : detailTarget.status === "active"
                ? `نشط — متبقي ${detailTarget.remainingDays ?? 0} يوم`
                : "بانتظار التفعيل"}
          </Text>
          {detailTarget.expiresAt && !detailTarget.isLifetime ? (
            <Text style={styles.meta}>
              تاريخ الانتهاء: {new Date(detailTarget.expiresAt).toLocaleString("ar-LB")}
            </Text>
          ) : null}
          <View style={[styles.row, { gap: 8, marginTop: 10 }]}>
            <SmallButton
              label="تجديد / تمديد الاشتراك"
              onPress={() => {
                const target = detailTarget;
                setDetailTarget(null);
                setRenewTarget(target);
                setRenewDays("30");
                setRenewLifetime(false);
                setRenewStack(true);
              }}
            />
          </View>
          <Pressable onPress={() => setDetailTarget(null)}>
            <Text style={styles.cancel}>إغلاق</Text>
          </Pressable>
        </View>
      )}

      {renewTarget && (
        <View style={styles.modal}>
          <Text style={styles.modalTitle}>
            تجديد اشتراك: {renewTarget.fullName || renewTarget.username}
          </Text>
          <View style={[styles.row, { flexWrap: "wrap", gap: 6, marginVertical: 6 }]}>
            <SmallButton label="30 يوم" onPress={() => { setRenewLifetime(false); setRenewDays("30"); }} />
            <SmallButton label="90 يوم" onPress={() => { setRenewLifetime(false); setRenewDays("90"); }} />
            <SmallButton label="365 يوم" onPress={() => { setRenewLifetime(false); setRenewDays("365"); }} />
            <SmallButton label="مفتوح" onPress={() => setRenewLifetime(true)} />
          </View>
          {!renewLifetime && (
            <>
              <Text style={styles.label}>عدد الأيام المخصص:</Text>
              <TextInput
                value={renewDays}
                onChangeText={setRenewDays}
                keyboardType="number-pad"
                style={styles.input}
                textAlign="right"
              />
              <View style={[styles.row, { gap: 6, marginBottom: 8 }]}>
                <SmallButton
                  label={renewStack ? "✓ إضافة على المتبقي" : "إضافة على المتبقي"}
                  onPress={() => setRenewStack(true)}
                />
                <SmallButton
                  label={!renewStack ? "✓ البدء من اليوم" : "البدء من اليوم"}
                  onPress={() => setRenewStack(false)}
                />
              </View>
            </>
          )}
          <Pressable onPress={handleRenewSubscription} style={styles.primary}>
            <Text style={styles.primaryText}>تأكيد التجديد الآن</Text>
          </Pressable>
          <Pressable onPress={() => setRenewTarget(null)}>
            <Text style={styles.cancel}>إلغاء</Text>
          </Pressable>
        </View>
      )}

      {selected && (
        <View style={styles.modal}>
          <Text style={styles.modalTitle}>
            تفعيل {selected.username || selected.email}
          </Text>
          <Text style={styles.meta}>
            {selected.name || ""} {selected.familyName || ""}
          </Text>
          <Text style={styles.label}>مدة التفعيل بالأيام</Text>
          <TextInput
            value={duration}
            onChangeText={setDuration}
            keyboardType="number-pad"
            style={styles.input}
            textAlign="right"
          />
          <Pressable onPress={activate} style={styles.primary}>
            <Text style={styles.primaryText}>تفعيل وإصدار الكود</Text>
          </Pressable>
          <Pressable onPress={() => setSelected(null)}>
            <Text style={styles.cancel}>إلغاء</Text>
          </Pressable>
        </View>
      )}
      </ScreenContainer>
    </AdminPasswordGate>
);
}
function SmallButton({
  label,
  onPress,
  danger = false,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.smallButton, danger && styles.smallButtonDanger]}
    >
      <Text
        style={[styles.smallButtonText, danger && styles.smallButtonDangerText]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}
const styles = StyleSheet.create({
  login: { flex: 1, justifyContent: "center", padding: 28 },
  logo: {
    alignSelf: "center",
    width: 82,
    height: 82,
    borderRadius: 27,
    backgroundColor: "#E6E3FF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  loginTitle: {
    color: "#FFF",
    fontSize: 25,
    fontWeight: "800",
    textAlign: "center",
  },
  loginHint: { color: "#C8C4F2", textAlign: "center", marginVertical: 22 },
  loginInput: {
    borderWidth: 1,
    borderColor: "#958BE8",
    borderRadius: 12,
    padding: 13,
    color: "#FFF",
    marginBottom: 10,
  },
  content: { padding: 18, paddingBottom: 100 },
  header: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  kicker: {
    color: "#6557D8",
    fontSize: 10,
    fontWeight: "800",
    textAlign: "right",
  },
  title: {
    color: "#14221F",
    fontSize: 23,
    fontWeight: "800",
    textAlign: "right",
    marginTop: 3,
  },
  refresh: {
    backgroundColor: "#E9E6FF",
    padding: 12,
    borderRadius: 11,
    alignItems: "center",
    marginBottom: 13,
  },
  refreshText: { color: "#6557D8", fontWeight: "800" },
  section: {
    backgroundColor: "#FFF",
    borderRadius: 17,
    padding: 14,
    marginBottom: 14,
  },
  sectionTitle: {
    color: "#25352E",
    fontSize: 16,
    fontWeight: "800",
    textAlign: "right",
  },
  count: { color: "#87938C", fontSize: 11, textAlign: "right", marginTop: 3 },
  empty: { color: "#87938C", textAlign: "center", padding: 20 },
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#EEF3EF",
    paddingVertical: 12,
    gap: 10,
  },
  rowCopy: { flex: 1 },
  rowTitle: { color: "#34453E", fontWeight: "800", textAlign: "right" },
  meta: { color: "#819087", fontSize: 10, textAlign: "right", marginTop: 3 },
  rowAction: { color: "#6557D8", fontWeight: "800" },
  cardRow: {
    flexDirection: "row-reverse",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF3EF",
    paddingVertical: 12,
  },
  codeBox: {
    backgroundColor: "#FFF8ED",
    borderRadius: 10,
    padding: 10,
    minWidth: 145,
  },
  codeLabel: { color: "#8A6A2E", fontSize: 10, textAlign: "right" },
  code: {
    color: "#8A6A2E",
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: 1,
    textAlign: "right",
    marginTop: 3,
  },
  reject: {
    color: "#C95F52",
    fontSize: 11,
    fontWeight: "800",
    textAlign: "right",
    marginTop: 8,
  },
  actionRow: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  smallButton: {
    borderRadius: 8,
    backgroundColor: "#E9E6FF",
    paddingVertical: 7,
    paddingHorizontal: 9,
  },
  smallButtonDanger: { backgroundColor: "#FCE9E6" },
  smallButtonText: { color: "#6557D8", fontSize: 10, fontWeight: "800" },
  smallButtonDangerText: { color: "#C95F52" },
  primary: {
    backgroundColor: "#6557D8",
    minHeight: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  primaryText: { color: "#FFF", fontWeight: "800" },
  modal: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 18,
    backgroundColor: "#FFF",
    borderRadius: 18,
    padding: 18,
    elevation: 8,
  },
  modalTitle: {
    color: "#14221F",
    fontSize: 18,
    fontWeight: "800",
    textAlign: "right",
  },
  label: {
    color: "#596961",
    fontSize: 11,
    fontWeight: "800",
    textAlign: "right",
    marginTop: 14,
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: "#DDD9F0",
    borderRadius: 11,
    padding: 11,
    color: "#25352E",
  },
  cancel: {
    color: "#68766E",
    textAlign: "center",
    padding: 12,
    fontWeight: "800",
  },
});
