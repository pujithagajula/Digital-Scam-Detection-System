import ScannerForm from "../components/ScannerForm.jsx";

export default function CallScannerPage() {
  return <ScannerForm buttonLabel="Check Call" description="Optionally enter the displayed number and describe what the caller said. This tool never listens to live calls or identifies callers." helper="The call description is analyzed; the number is not looked up or saved." label="What happened on the call?" placeholder="For example: The caller said they were from the police and threatened digital arrest..." title="Did the caller say something concerning?" type="Call" />;
}
