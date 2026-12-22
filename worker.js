import { onRequestGet as supportGet, onRequestPost as supportPost } from "./functions/api/support.js";
import { onRequestGet as publicRequestsGet, onRequestPost as publicRequestsPost, onRequestPatch as publicRequestsPatch } from "./functions/api/public-requests.js";
import { onRequestGet as schoolRegistrationGet, onRequestPost as schoolRegistrationPost, onRequestPatch as schoolRegistrationPatch } from "./functions/api/school-registration.js";
import { onRequestPost as supportUpgradePost } from "./functions/api/support-upgrade.js";
import { onRequestPost as learnerGuardiansPost } from "./functions/api/learner-guardians.js";
import { onRequestPost as subscriptionPreferencePost } from "./functions/api/school-subscription-preference.js";
import { onRequestPost as paybillValidationPost } from "./functions/api/payments/mpesa/paybill/validation.js";
import { onRequestPost as paybillConfirmationPost } from "./functions/api/payments/mpesa/paybill/confirmation.js";
import { onRequestPost as aiDiagnosticsPost } from "./functions/api/ai-diagnostics.js";
import { onRequestGet as feeReceiptsGet, onRequestPost as feeReceiptsPost } from "./functions/api/fee-receipts.js";
import { onRequestGet as outputTemplatesGet, onRequestPost as outputTemplatesPost } from "./functions/api/output-templates.js";
import { onRequestPost as bulkLearnerImportPost } from "./functions/api/bulk-import-learners.js";
import { onRequestPost as bulkEnrollmentImportPost } from "./functions/api/bulk-import-enrollments.js";
import { onRequestPost as bulkLearnerAreasPost } from "./functions/api/bulk-learner-learning-areas.js";
import { onRequestPost as timetableGeneratePost } from "./functions/api/timetable-generate.js";
import { onRequestGet as timetablePreferencesGet, onRequestPost as timetablePreferencesPost } from "./functions/api/timetable-preferences.js";
import { onRequestGet as timetableRunsGet } from "./functions/api/timetable-runs.js";
import { onRequestPost as assessmentMarksBulkPost } from "./functions/api/assessment-marks-bulk.js";
import { onRequestGet as assessmentMarksApprovalGet, onRequestPost as assessmentMarksApprovalPost } from "./functions/api/assessment-marks-approval.js";
import { onRequestGet as teacherMarkingScopeGet } from "./functions/api/teacher-marking-scope.js";
import { onRequestPost as assessmentMarkDeletePost } from "./functions/api/assessment-mark-delete.js";
import { onRequestGet as assessmentDeadlineExtensionsGet, onRequestPost as assessmentDeadlineExtensionsPost, onRequestPatch as assessmentDeadlineExtensionsPatch } from "./functions/api/assessment-deadline-extensions.js";
import { onRequestPost as reportCardGeneratePost } from "./functions/api/report-card-generate.js";
import { onRequestPost as reportCardPublishPost } from "./functions/api/report-card-publish.js";
import { onRequestPost as reportCardApprovePost } from "./functions/api/report-card-approve.js";
import { onRequestGet as schoolWorkspaceSummaryGet, onRequestPostMotto as schoolMottoPost } from "./functions/api/school-workspace-summary.js";
import { onRequestGet as platformControlsGet, onRequestPost as platformControlsPost } from "./functions/api/platform-controls.js";
import { onRequestGet as platformAccessGet, onRequestPatch as platformAccessPatch } from "./functions/api/platform-access.js";
import { onRequestGet as sampleDataGet, onRequestDelete as sampleDataDelete } from "./functions/api/sample-data.js";
import { onRequestGet as terminologyGet } from "./functions/api/terminology.js";
import { onRequestGet as systemGuideGet } from "./functions/api/system-guide.js";
import { runScheduledAutomations } from "./functions/api/scheduled-automations.js";
import { onRequestPostStk as mpesaStkPost, onRequestPostCallback as mpesaCallbackPost, onRequestPostSoda as mpesaSodaPost, onRequestGetSoda as mpesaSodaGet } from "./functions/api/mpesa-payments.js";
import { onRequestGet as paymentProviderStatusGet } from "./functions/api/payment-provider-status.js";
import { onRequestGet as schoolLogoGet, onRequestPost as schoolLogoPost } from "./functions/api/school-branding.js";
import { onRequestGetSettings as admissionSettingsGet, onRequestPostSettings as admissionSettingsPost, onRequestPostNextAdmissionNumber as nextAdmissionNumberPost, onRequestPostPhotos as learnerPhotosPost, onRequestGetPhoto as learnerPhotoGet, onRequestDeletePhoto as learnerPhotoDelete } from "./functions/api/learner-photos.js";
import { onRequestGet as schoolDocumentsGet, onRequestPost as schoolDocumentsPost, onRequestDelete as schoolDocumentsDelete } from "./functions/api/documents.js";
import { onRequestPost as boardingTransferPost } from "./functions/api/boarding-transfer.js";
import { onRequestPost as learnerStreamTransferPost } from "./functions/api/learner-stream-transfer.js";
import { onRequestGet as platformBackupsGet } from "./functions/api/backups.js";
import { onRequestGet as recoveryGet, onRequestPost as recoveryPost } from "./functions/api/recovery.js";
import { onRequestGet as academicPeriodGet } from "./functions/api/academic-period.js";
import { onRequestGet as schoolOutputPreferencesGet, onRequestPost as schoolOutputPreferencesPost } from "./functions/api/school-output-preferences.js";
import { onRequestGet as healthGet } from "./functions/api/health.js";
import { onRequestGet as setupStatusGet } from "./functions/api/setup-status.js";
import { onRequestPost as setupDatabasePost } from "./functions/api/setup-database.js";
import { onRequestGet as schoolsGet, onRequestPost as schoolsPost, onRequestPatch as schoolsPatch } from "./functions/api/schools.js";
import { onRequestGet as dataGet, onRequestPost as dataPost, onRequestPatch as dataPatch, onRequestDelete as dataDelete } from "./functions/api/data.js";
import { onRequestPost as upgradePost } from "./functions/api/upgrade.js";
import { onRequestPost as accessUpgradePost } from "./functions/api/access-upgrade.js";
import { onRequestPost as schoolAdminPost, onRequestPatch as schoolAdminPatch } from "./functions/api/school-admin.js";
import { onRequestGet as schoolUsersGet, onRequestPost as schoolUsersPost } from "./functions/api/school-users.js";
import { onRequestGet as schoolNameRequestsGet, onRequestPost as schoolNameRequestsPost, onRequestPatch as schoolNameRequestsPatch } from "./functions/api/school-name-requests.js";
import { onRequestPost as auditEventPost } from "./functions/api/audit-events.js";
import { onRequestGet as portalGet } from "./functions/api/portal.js";
import { onRequestGet as brandingGet, onRequestPost as brandingPost, onRequestGetLogo as brandingLogoGet, onRequestPostLogo as brandingLogoPost, onRequestGetStorageStatus as storageStatusGet, onRequestGetLoginBackground as loginBackgroundGet, onRequestPostLoginBackground as loginBackgroundPost } from "./functions/api/branding.js";
import { onRequestGet as profilePhotoGet, onRequestPost as profilePhotoPost } from "./functions/api/auth/profile-photo.js";
import { onRequestPost as accountLookupPost, onRequestPostUsernameAvailability } from "./functions/api/account-lookup.js";
import {
  onRequestPostSetupAdmin,
  onRequestPostLogin,
  onRequestGetMe,
  onRequestPostLogout,
  onRequestPostProfile,
  onRequestPostChangePassword,
  onRequestPostPasswordResetRequest,
  onRequestPostPasswordResetConfirm,
  onRequestPostUsernameRecoveryRequest,
  onRequestPostUsernameRecoveryConfirm,
  getAuthenticatedSession
} from "./functions/api/auth.js";

const jsonNotFound = () => Response.json(
  { ok: false, error: "API route not found." },
  { status: 404, headers: { "Cache-Control": "no-store" } }
);

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(runScheduledAutomations(env, controller.scheduledTime));
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // Canonical public URLs never expose implementation filenames.
    const cleanPages={"/login":"/login.html","/setup-admin":"/setup-admin.html","/setup-database":"/setup-database.html","/school-portal":"/school-portal.html","/parent-portal":"/parent-portal.html","/super-admin":"/super-admin.html"};
    const legacyToClean={"/login.html":"/login","/setup-admin.html":"/setup-admin","/setup-database.html":"/setup-database","/school-portal.html":"/school-portal","/parent-portal.html":"/parent-portal","/super-admin.html":"/super-admin"};
    if(legacyToClean[url.pathname]&&!url.pathname.startsWith("/api/"))return Response.redirect(new URL(legacyToClean[url.pathname]+url.search,url),301);
    const route=url.pathname;
    if (route.startsWith("/api/") && !["/api/auth/login","/api/auth/me","/api/auth/logout","/api/health","/api/setup-status","/api/setup-database","/api/school-registration"].includes(route)) {
      let policySession;
      try {
        policySession = await getAuthenticatedSession(request, env);
      } catch (error) {
        if (route === "/api/timetable/generate") {
          console.error("Timetable generation session-policy failure", error);
          return Response.json({ok:false,error:"Navstar could not validate the session for timetable generation.",diagnostic:String(error?.message||error||"Unknown session error").slice(0,300)},{status:500,headers:{"Cache-Control":"no-store"}});
        }
        throw error;
      }
      if (policySession && !policySession.is_super_admin) {
        const mode = policySession.access_mode || "full";
        const billingAllowed = ["/api/auth/me","/api/auth/logout","/api/school-workspace-summary","/api/terminology","/api/system-guide","/api/support","/api/payments/mpesa/stkpush","/api/payments/mpesa/soda","/api/school-subscription-preference"].includes(route) || /^\/api\/data\/(invoices|payments|subscriptions)$/.test(route);
        const readOnlyPaymentAllowed = route === "/api/payments/mpesa/stkpush" || route === "/api/payments/mpesa/soda" || route === "/api/support";
        const locked = mode === "block_all" || (mode === "billing_only" && !billingAllowed) || (mode === "read_only" && !["GET","HEAD","OPTIONS"].includes(request.method) && !readOnlyPaymentAllowed);
        if (locked) return Response.json({ ok:false, error: policySession.access_notice || "This school account is restricted by its subscription policy. Contact Navstar Analytics or open Billing & Support.", accessMode:mode }, { status:423, headers:{"Cache-Control":"no-store"} });
      }
    }
    if (route === "/api/platform-access") {
      if (request.method === "GET") return platformAccessGet({ request, env });
      if (request.method === "PATCH") return platformAccessPatch({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, PATCH" } });
    }
    if (route === "/api/platform-controls") {
      if (request.method === "GET") return platformControlsGet({ request, env });
      if (request.method === "POST") return platformControlsPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/payment-provider-status") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return paymentProviderStatusGet({ request, env });
    }
    if (route === "/api/payments/mpesa/stkpush") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return mpesaStkPost({ request, env });
    }
    if (route === "/api/payments/mpesa/soda") { if(request.method==="POST")return mpesaSodaPost({request,env});if(request.method==="GET")return mpesaSodaGet({request,env});return new Response("Method not allowed",{status:405,headers:{Allow:"GET, POST"}}); }
    if(route==="/api/learner-guardians"){if(request.method!=="POST")return new Response("Method not allowed",{status:405,headers:{Allow:"POST"}});return learnerGuardiansPost({request,env});}
    if(route==="/api/school-subscription-preference"){if(request.method!=="POST")return new Response("Method not allowed",{status:405,headers:{Allow:"POST"}});return subscriptionPreferencePost({request,env});}
    if(route==="/api/payments/mpesa/paybill/validation"){if(request.method!=="POST")return new Response("Method not allowed",{status:405,headers:{Allow:"POST"}});return paybillValidationPost({request,env});}
    if(route==="/api/payments/mpesa/paybill/confirmation"){if(request.method!=="POST")return new Response("Method not allowed",{status:405,headers:{Allow:"POST"}});return paybillConfirmationPost({request,env});}
    if (route === "/api/payments/mpesa/callback") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return mpesaCallbackPost({ request, env });
    }
    if (route === "/api/system-guide") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return systemGuideGet({ request, env });
    }
    if (route === "/api/terminology") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return terminologyGet({ request, env });
    }
    if (route === "/api/sample-data") {
      if (request.method === "GET") return sampleDataGet({ request, env });
      if (request.method === "DELETE") return sampleDataDelete({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, DELETE" } });
    }
    if (route === "/api/school-motto") { if(request.method!=="POST")return new Response("Method not allowed",{status:405,headers:{Allow:"POST"}});return schoolMottoPost({request,env}); }
    if (route === "/api/school-workspace-summary") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return schoolWorkspaceSummaryGet({ request, env });
    }
    if (route === "/api/academic-period") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return academicPeriodGet({ request, env });
    }
    if (route === "/api/school-output-preferences") {
      if (request.method === "GET") return schoolOutputPreferencesGet({ request, env });
      if (request.method === "POST") return schoolOutputPreferencesPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/health") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return healthGet({ request, env, params: {}, data: {}, waitUntil: promise => ctx.waitUntil(promise) });
    }
    if (route === "/api/setup-status") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return setupStatusGet({ request, env, params: {}, data: {}, waitUntil: promise => ctx.waitUntil(promise) });
    }
    if (route === "/api/setup-database") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return setupDatabasePost({ request, env, params: {}, data: {}, waitUntil: promise => ctx.waitUntil(promise) });
    }
    if (route === "/api/admission-settings") {
      if (request.method === "GET") return admissionSettingsGet({ request, env });
      if (request.method === "POST") return admissionSettingsPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/admission-numbers/next") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return nextAdmissionNumberPost({ request, env });
    }
    if (route === "/api/learner-photos") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return learnerPhotosPost({ request, env });
    }
    if (route.startsWith("/api/learner-photos/")) { if (request.method === "GET") return learnerPhotoGet({ request, env }); if (request.method === "DELETE") return learnerPhotoDelete({ request, env }); return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, DELETE" } }); }
    if (route === "/api/documents" || route.startsWith("/api/documents/")) { if (request.method === "GET") return schoolDocumentsGet({ request, env }); if (request.method === "POST" && route === "/api/documents") return schoolDocumentsPost({ request, env }); if (request.method === "DELETE" && route.startsWith("/api/documents/")) return schoolDocumentsDelete({ request, env }); return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST, DELETE" } }); }
    if (route === "/api/boarding/transfer") { if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } }); return boardingTransferPost({ request, env }); }
    if (route === "/api/learner-stream-transfer") { if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } }); return learnerStreamTransferPost({ request, env }); }
    if (route === "/api/backups" || route.startsWith("/api/backups/")) { if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } }); return platformBackupsGet({ request, env }); }
    if (route === "/api/school-branding/logo") {
      if (request.method === "GET") return schoolLogoGet({ request, env });
      if (request.method === "POST") return schoolLogoPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/assessment-marks/bulk") { if(request.method!=="POST")return new Response("Method not allowed",{status:405,headers:{Allow:"POST"}});return assessmentMarksBulkPost({request,env}); }
    if (route === "/api/assessment-marks-approval") {
      if (request.method === "GET") return assessmentMarksApprovalGet({ request, env });
      if (request.method === "POST") return assessmentMarksApprovalPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/teacher-marking-scope") { if(request.method!=="GET")return new Response("Method not allowed",{status:405,headers:{Allow:"GET"}});return teacherMarkingScopeGet({request,env}); }
    if (route === "/api/assessment-marks/delete") { if(request.method!=="POST")return new Response("Method not allowed",{status:405,headers:{Allow:"POST"}});return assessmentMarkDeletePost({request,env}); }
    if (route === "/api/assessment-deadline-extensions") {
      if(request.method==="GET")return assessmentDeadlineExtensionsGet({request,env});
      if(request.method==="POST")return assessmentDeadlineExtensionsPost({request,env});
      if(request.method==="PATCH")return assessmentDeadlineExtensionsPatch({request,env});
      return new Response("Method not allowed",{status:405,headers:{Allow:"GET, POST, PATCH"}});
    }
    if (route === "/api/report-cards/generate") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return reportCardGeneratePost({ request, env });
    }
    if (route === "/api/report-cards/approve") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return reportCardApprovePost({ request, env });
    }
    if (route === "/api/report-cards/publish") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return reportCardPublishPost({ request, env });
    }
    if (route === "/api/timetable-runs") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return timetableRunsGet({ request, env });
    }
    if (route === "/api/timetable-preferences") {
      if (request.method === "GET") return timetablePreferencesGet({ request, env });
      if (request.method === "POST") return timetablePreferencesPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/timetable/generate") {
      if (request.method !== "POST") return Response.json({ok:false,error:"Method not allowed."},{status:405,headers:{"Allow":"POST","Cache-Control":"no-store"}});
      try {
        return await timetableGeneratePost({ request, env });
      } catch (error) {
        console.error("Timetable generation route failure", error);
        return Response.json({ok:false,error:"Timetable generation encountered a server error. No successful timetable generation was confirmed.",diagnostic:String(error?.message||error||"Unknown server error").slice(0,300)},{status:500,headers:{"Cache-Control":"no-store"}});
      }
    }
    if (route === "/api/bulk-learner-learning-areas") { if(request.method!=="POST")return new Response("Method not allowed",{status:405,headers:{Allow:"POST"}});return bulkLearnerAreasPost({request,env}); }
    if (route === "/api/bulk-import/enrollments") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return bulkEnrollmentImportPost({ request, env });
    }
    if (route === "/api/bulk-import/learners") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return bulkLearnerImportPost({ request, env });
    }
    if (route === "/api/output-templates") {
      if (request.method === "GET") return outputTemplatesGet({ request, env });
      if (request.method === "POST") return outputTemplatesPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/fee-receipts") {
      if (request.method === "GET") return feeReceiptsGet({ request, env });
      if (request.method === "POST") return feeReceiptsPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/public-requests") {
      if (request.method === "GET") return publicRequestsGet({ request, env });
      if (request.method === "POST") return publicRequestsPost({ request, env });
      if (request.method === "PATCH") return publicRequestsPatch({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST, PATCH" } });
    }
    if (route === "/api/school-registration") {
      if (request.method === "GET") return schoolRegistrationGet({ request, env });
      if (request.method === "POST") return schoolRegistrationPost({ request, env });
      if (request.method === "PATCH") return schoolRegistrationPatch({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST, PATCH" } });
    }
    if (route === "/api/support") {
      if (request.method === "GET") return supportGet({ request, env });
      if (request.method === "POST") return supportPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/system/support-upgrade") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return supportUpgradePost({ request, env });
    }
    if (route === "/api/ai/diagnostics") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return aiDiagnosticsPost({ request, env });
    }
    if (route === "/api/system/access-upgrade") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return accessUpgradePost({ request, env });
    }
    if (route === "/api/system/upgrade") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return upgradePost({ request, env });
    }
    if (route.startsWith("/api/data/")) {
      if (request.method === "GET") return dataGet({ request, env });
      if (request.method === "POST") return dataPost({ request, env });
      if (request.method === "PATCH") return dataPatch({ request, env });
      if (request.method === "DELETE") return dataDelete({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST, PATCH, DELETE" } });
    }
    if (route === "/api/recovery" || route.startsWith("/api/recovery/")) {
      if (request.method === "GET") return recoveryGet({ request, env });
      if (request.method === "POST" && route === "/api/recovery") return recoveryPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/audit-events") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return auditEventPost({ request, env });
    }
    if (route === "/api/school-name-requests") {
      if (request.method === "GET") return schoolNameRequestsGet({ request, env });
      if (request.method === "POST") return schoolNameRequestsPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route.startsWith("/api/school-name-requests/") && request.method === "PATCH") return schoolNameRequestsPatch({ request, env });
    if (route === "/api/schools") {
      if (request.method === "GET") return schoolsGet({ request, env });
      if (request.method === "POST") return schoolsPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    // School profile PATCH requests are handled by the wildcard route below.
    if (route.startsWith("/api/schools/") && route.endsWith("/users")) {
      if (request.method === "GET") return schoolUsersGet({ request, env });
      if (request.method === "POST") return schoolUsersPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route.startsWith("/api/schools/") && route.endsWith("/admin")) {
      if (request.method === "POST") return schoolAdminPost({ request, env });
      if (request.method === "PATCH") return schoolAdminPatch({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "POST, PATCH" } });
    }
    if (route.startsWith("/api/schools/")) {
      if (request.method === "PATCH") return schoolsPatch({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "PATCH" } });
    }
    if (route === "/api/setup-admin") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return onRequestPostSetupAdmin({ request, env });
    }
    if (route === "/api/storage/status") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return storageStatusGet({ request, env });
    }
    if (route === "/api/branding/login-background") {
      if (request.method === "GET") return loginBackgroundGet({ request, env });
      if (request.method === "POST") return loginBackgroundPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/branding/logo") {
      if (request.method === "GET") return brandingLogoGet({ request, env });
      if (request.method === "POST") return brandingLogoPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/branding") {
      if (request.method === "GET") return brandingGet({ request, env });
      if (request.method === "POST") return brandingPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/portal/me") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return portalGet({ request, env });
    }
    if (route === "/api/auth/username-availability") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return onRequestPostUsernameAvailability({ request, env });
    }
    if (route === "/api/auth/account-lookup") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return accountLookupPost({ request, env });
    }
    if (route === "/api/auth/username-recovery/request") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return onRequestPostUsernameRecoveryRequest({ request, env });
    }
    if (route === "/api/auth/username-recovery/confirm") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return onRequestPostUsernameRecoveryConfirm({ request, env });
    }
    if (route === "/api/auth/password-reset/request") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return onRequestPostPasswordResetRequest({ request, env });
    }
    if (route === "/api/auth/password-reset/confirm") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return onRequestPostPasswordResetConfirm({ request, env });
    }
    if (route === "/api/auth/login") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return onRequestPostLogin({ request, env });
    }
    if (route === "/api/auth/me") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return onRequestGetMe({ request, env });
    }
    if (route === "/api/auth/logout") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return onRequestPostLogout({ request, env });
    }
    if (route === "/api/auth/profile-photo") {
      if (request.method === "GET") return profilePhotoGet({ request, env });
      if (request.method === "POST") return profilePhotoPost({ request, env });
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, POST" } });
    }
    if (route === "/api/auth/profile") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return onRequestPostProfile({ request, env });
    }
    if (route === "/api/auth/change-password") {
      if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
      return onRequestPostChangePassword({ request, env });
    }

    if (route === "/" || route === "/index.html") {
      try {
        const state = await setupStatusGet({ request, env, params: {}, data: {} });
        const data = await state.json();
        if (data.ok && data.setupRequired) return Response.redirect(new URL("/setup-admin", url), 302);
      } catch {}
    }
    // The browser cannot attach the tab-scoped X-Navstar-Session header to a
    // top-level document navigation. Therefore, never gate static workspace
    // shells with getAuthenticatedSession here: doing so sends every successful
    // login straight back to /login. The workspace JavaScript validates the
    // tab-scoped token through /api/auth/me, and every data/API route remains
    // protected by getAuthenticatedSession.
    if (route === "/") return Response.redirect(new URL("/login", url), 302);
    if (env.ASSETS) {
      const assetUrl=new URL(url);
      if(cleanPages[route])assetUrl.pathname=cleanPages[route];
      const assetRequest=assetUrl.href!==request.url?new Request(assetUrl.toString(),request):request;
      return env.ASSETS.fetch(assetRequest);
    }
    return jsonNotFound();
  }
};
