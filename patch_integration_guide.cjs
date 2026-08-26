const fs = require('fs');
let code = fs.readFileSync('src/components/SmartCitizenPortal.tsx', 'utf8');

const devGuideComponent = `
const renderIntegrationGuide = (serviceId: string) => {
  let requiredApis = [];
  let available = [];
  
  if (serviceId === "report-issue" || serviceId === "emergency-sos") {
    available = ["Saved to Firebase Cloud Firestore", "Incident Broadcasted to Admin Real-time Twin"];
    requiredApis = ["Integration with City 311 / CRM Ticketing API", "WhatsApp Business API for Citizen Updates"];
  } else if (serviceId === "pay-bills") {
    available = ["Saved to Firebase Cloud Firestore", "Mock Calculation Engine"];
    requiredApis = ["Bharat Bill Payment System (BBPS) API", "Razorpay / Stripe Payment Gateway SDK"];
  } else if (serviceId === "book-appointment") {
    available = ["Saved to Firebase Cloud Firestore"];
    requiredApis = ["NIC e-District UP API", "Departmental Calendar Sync API"];
  } else if (serviceId === "apply-schemes") {
    available = ["Saved to Firebase Cloud Firestore"];
    requiredApis = ["Aadhaar eKYC API", "Direct Benefit Transfer (DBT) API Integration"];
  } else if (serviceId === "request-certificates") {
    available = ["Saved to Firebase Cloud Firestore"];
    requiredApis = ["IGRS UP / eNagarSewa Certificate Generation API", "DigiLocker Integration API"];
  } else {
    return null;
  }

  return (
    <div className="mt-6 text-left border border-blue-500/20 bg-blue-500/5 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <Bot className="w-4 h-4 text-blue-400" />
        <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">Developer Real-World Integration Guide</span>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <span className="text-[10px] text-emerald-400 font-mono uppercase block mb-1">✓ Currently Implemented (Preview)</span>
          <ul className="text-xs text-emerald-100/70 list-disc pl-4 space-y-1">
            {available.map((item, idx) => <li key={idx}>{item}</li>)}
          </ul>
        </div>
        <div>
          <span className="text-[10px] text-amber-400 font-mono uppercase block mb-1">⚠️ Required for Production</span>
          <ul className="text-xs text-amber-100/70 list-disc pl-4 space-y-1">
            {requiredApis.map((item, idx) => <li key={idx}>{item}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
};
`;

// Insert the devGuideComponent before the main component
code = code.replace(
  'export default function SmartCitizenPortal({',
  devGuideComponent + '\nexport default function SmartCitizenPortal({'
);

// Inject into step 3
const step3Target = `                    <p className="text-zinc-400 text-xs font-sans max-w-sm mx-auto leading-relaxed">
                      {isHindi 
                        ? "आपका सुरक्षा शिकायत या भुगतान अनुरोध नोड सफलतापूर्वक नगर पालिका बही में दर्ज किया गया है।" 
                        : "Your municipal action is fully validated, signed with a cryptographic ledger hash, and dispatched to Sector 62 response authorities."}
                    </p>
                  </motion.div>`;

const step3Replace = `                    <p className="text-zinc-400 text-xs font-sans max-w-sm mx-auto leading-relaxed">
                      {isHindi 
                        ? "आपका सुरक्षा शिकायत या भुगतान अनुरोध नोड सफलतापूर्वक नगर पालिका बही में दर्ज किया गया है।" 
                        : "Your municipal action is fully validated and saved to the Cloud Database."}
                    </p>
                    {renderIntegrationGuide(selectedService.id)}
                  </motion.div>`;
code = code.replace(step3Target, step3Replace);

fs.writeFileSync('src/components/SmartCitizenPortal.tsx', code);
