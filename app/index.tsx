import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  SafeAreaView,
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
  // The admin app intentionally targets the shared Masrofi API, not this
  // standalone project's automatically provisioned API. The public URL is
  // configurable for future production deployments and contains no secret.
  const configured =
    process.env.EXPO_PUBLIC_SHARED_API_BASE_URL ??
    Constants.expoConfig?.extra?.sharedApiBaseUrl ??
    "https://masrofi-admin-new.onrender.com";
  return configured.replace(/\/$/, "");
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
  const [signedIn, setSignedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [activationRequests, setActivationRequests] = useState<Activation[]>(
    [],
  );
  const [resetRequests, setResetRequests] = useState<Reset[]>([]);
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [showSubscribersModal, setShowSubscribersModal] = useState(false);
  const [subscriberSearch, setSubscriberSearch] = useState("");
  const [deviceRequests, setDeviceRequests] = useState<DeviceRequest[]>([]);
  const [duration, setDuration] = useState("30");
  const [selected, setSelected] = useState<Activation | null>(null);
  const [loading, setLoading] = useState(false);
  async function refresh() {
    setLoading(true);
    try {
      const [activation, resets, devices, usersList] = await Promise.all([
        trpc("admin.pendingRequests"),
        trpc("admin.pendingPasswordResetRequests"),
        trpc("admin.pendingDeviceRequests"),
        trpc("admin.usersList"),
      ]);
      setActivationRequests(activation ?? []);
      setResetRequests(resets ?? []);
      setDeviceRequests(devices ?? []);
      setSubscribers(Array.isArray(usersList) ? usersList : []);
    } catch (e: any) {
      Alert.alert("تعذر تحميل الطلبات", e.message);
    } finally {
      setLoading(false);
    }
  }
  async function managerLogin() {
    if (username.trim() !== "powersol" || password !== "hadi2010") {
      Alert.alert("تعذر الدخول", "اسم المستخدم أو كلمة المرور غير صحيحة");
      return;
    }
    setLoading(true);
    try {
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
          userId: selected.userId,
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

        <View style={{
          alignSelf: "center",
          marginTop: 32,
          paddingVertical: 11,
          paddingHorizontal: 26,
          borderRadius: 999,
          backgroundColor: "#0F2B23",
          borderWidth: 1.5,
          borderColor: "#D4AF37",
          alignItems: "center",
          justifyContent: "center",
        }}>
          <Text style={{
            color: "#FFFFFF",
            fontSize: 16,
            fontWeight: "800",
          }}>تصميم : <Text style={{ color: "#F7E7B4" }}>ابو محمد دهيني</Text></Text>
        </View>
        </View>
      </ScreenContainer>
    );
  return (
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

        <Section title={`المشتركون الفاعلون (${subscribers.length})`}>
          <Pressable
            onPress={() => setShowSubscribersModal(true)}
            style={{ backgroundColor: "#1F7A54", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 14, flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}
          >
            <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 15 }}>عرض المشتركين الفاعلين والبحث</Text>
            <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 14 }}>{subscribers.length} مشترك ◀</Text>
          </Pressable>
        </Section>

        <Modal visible={showSubscribersModal} animationType="slide" onRequestClose={() => setShowSubscribersModal(false)}>
          <SafeAreaView style={{ flex: 1, backgroundColor: "#F5F8F6" }}>
            <View style={{ padding: 16, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "#E2ECE7" }}>
              <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <Text style={{ fontSize: 18, fontWeight: "800", color: "#132A20" }}>المشتركون الفاعلون ({subscribers.length})</Text>
                <Pressable onPress={() => setShowSubscribersModal(false)} style={{ backgroundColor: "#EEF4F1", paddingVertical: 7, paddingHorizontal: 14, borderRadius: 10 }}>
                  <Text style={{ fontWeight: "800", color: "#132A20" }}>إغلاق ✕</Text>
                </Pressable>
              </View>
              <TextInput
                value={subscriberSearch}
                onChangeText={setSubscriberSearch}
                placeholder="ابحث بالاسم، العائلة، اسم المستخدم، البلد، أو الهاتف..."
                placeholderTextColor="#7A8E84"
                textAlign="right"
                style={{ backgroundColor: "#F3F7F5", borderWidth: 1, borderColor: "#D6E5DD", borderRadius: 12, padding: 12, fontSize: 14, color: "#132A20" }}
              />
            </View>

            <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
              {subscribers
                .filter((u) => {
                  const q = subscriberSearch.trim().toLowerCase();
                  if (!q) return true;
                  return [u.firstName, u.lastName, u.fullName, u.username, u.country, u.phone, u.email]
                    .some((val) => String(val || "").toLowerCase().includes(q));
                })
                .map((u, idx) => {
                  const days = Number(u.remainingDays ?? 0);
                  const isExpired = days <= 0;
                  return (
                    <View key={u.id || u.username || String(idx)} style={{ backgroundColor: "#FFFFFF", borderRadius: 16, padding: 14, borderWidth: 1, borderColor: "#DCE8E2", gap: 6 }}>
                      <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#EEF4F1", paddingBottom: 8 }}>
                        <Text style={{ fontSize: 16, fontWeight: "800", color: "#132A20" }}>{idx + 1}. {u.fullName || u.username}</Text>
                        <View style={{ backgroundColor: isExpired ? "#FDECEC" : "#E6F4ED", paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 }}>
                          <Text style={{ color: isExpired ? "#C93B3B" : "#1F7A54", fontWeight: "800", fontSize: 12 }}>
                            {isExpired ? "منتهي الاشتراك" : `متبقي ${days} يوم`}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.meta}>الاسم: {u.firstName || u.fullName || u.username}</Text>
                      <Text style={styles.meta}>العائلة: {u.lastName || "غير مسجل"}</Text>
                      <Text style={styles.meta}>اسم المستخدم: {u.username}</Text>
                      <Text style={styles.meta}>تاريخ الولادة: {u.birthDate || "غير مسجل"}</Text>
                      <Text style={styles.meta}>البلد: {u.country || "غير مسجل"}</Text>
                      <Text style={styles.meta}>رقم الهاتف: {u.phone || "غير مسجل"}</Text>
                      <Text style={styles.meta}>البريد الإلكتروني: {u.email || "غير مسجل"}</Text>
                      {Boolean(u.phone && u.phone !== "غير مسجل") ? (
                        <View style={{ alignItems: "flex-end", marginTop: 4 }}>
                          <SmallButton label="نسخ رقم الهاتف" onPress={() => copyCode(String(u.phone))} />
                        </View>
                      ) : null}
                    </View>
                  );
                })}
            </ScrollView>
          </SafeAreaView>
        </Modal>

      <View style={{
        alignSelf: "center",
        marginTop: 28,
        marginBottom: 18,
        paddingVertical: 12,
        paddingHorizontal: 28,
        borderRadius: 999,
        backgroundColor: "#173D32",
        borderWidth: 1.5,
        borderColor: "#D4AF37",
        alignItems: "center",
        justifyContent: "center",
        elevation: 4,
      }}>
        <Text style={{
          color: "#FFFFFF",
          fontSize: 17,
          fontWeight: "800",
        }}>تصميم : <Text style={{ color: "#F7E7B4" }}>ابو محمد دهيني</Text></Text>
      </View>
    </ScrollView>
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
