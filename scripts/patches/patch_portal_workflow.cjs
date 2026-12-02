const fs = require('fs');
let code = fs.readFileSync('src/components/SmartCitizenPortal.tsx', 'utf8');

// 1. Update the Props Interface
code = code.replace(
  'addAuditLog?: (type: "INFO" | "WARNING" | "CRITICAL" | "ACTION", message: string) => void;',
  'addAuditLog?: (type: "INFO" | "WARNING" | "CRITICAL" | "ACTION", message: string) => void;\n  onSubmitRequest?: (serviceId: string, details: any) => void;\n  citizenRequests?: any[];'
);

// 2. Add props to the component definition
code = code.replace(
  'export default function SmartCitizenPortal({ language, onAddIncident, addAuditLog }: SmartCitizenPortalProps) {',
  'export default function SmartCitizenPortal({ language, onAddIncident, onSubmitRequest, citizenRequests = [], addAuditLog }: SmartCitizenPortalProps) {'
);

// 3. Update the handleWorkflowSubmit function to handle all forms and save them
const oldSubmit = `  const handleWorkflowSubmit = () => {
    // Perform custom dispatch or state modification based on workflow type
    if (selectedService?.id === "report-issue" || selectedService?.id === "emergency-sos") {
      if (onAddIncident) {
        onAddIncident(
          selectedService?.id === "emergency-sos" ? "Medical Emergency" : (issueType as any),
          issueDesc || \`Reported via Citizen Portal: \${issueType} at \${issueLoc}\`,
          28.6273, // Noida sector 62 coordinates
          77.3725,
          mediaFile || undefined
        );
      }
    }

    if (addAuditLog) {
      addAuditLog(
        selectedService?.id === "emergency-sos" ? "CRITICAL" : "ACTION",
        \`Citizen successfully filed request inside '\${selectedService?.titleEn}' guided module.\`
      );
    }

    setActiveStep(3); // Go to success step
  };`;

const newSubmit = `  const handleWorkflowSubmit = () => {
    if (!selectedService) return;

    if (selectedService.id === "report-issue" || selectedService.id === "emergency-sos") {
      if (onAddIncident) {
        onAddIncident(
          selectedService.id === "emergency-sos" ? "Medical Emergency" : (issueType as any),
          issueDesc || \`Reported via Citizen Portal: \${issueType} at \${issueLoc}\`,
          28.6273, // Noida sector 62 coordinates
          77.3725,
          mediaFile || undefined
        );
      }
    } else if (selectedService.id === "pay-bills") {
      if (onSubmitRequest) onSubmitRequest(selectedService.id, { billType, billAmount });
    } else if (selectedService.id === "book-appointment") {
      if (onSubmitRequest) onSubmitRequest(selectedService.id, { apptDept, apptDate });
    } else if (selectedService.id === "apply-schemes") {
      if (onSubmitRequest) onSubmitRequest(selectedService.id, { schemeSelected });
    } else if (selectedService.id === "request-certificates") {
      if (onSubmitRequest) onSubmitRequest(selectedService.id, { certType });
    }

    if (addAuditLog) {
      addAuditLog(
        selectedService.id === "emergency-sos" ? "CRITICAL" : "ACTION",
        \`Citizen successfully filed request inside '\${selectedService.titleEn}' guided module.\`
      );
    }

    setActiveStep(3); // Go to success step
  };`;

code = code.replace(oldSubmit, newSubmit);

fs.writeFileSync('src/components/SmartCitizenPortal.tsx', code);
