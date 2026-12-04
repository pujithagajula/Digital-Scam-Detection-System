import ScannerForm from "../components/ScannerForm.jsx";

export default function UrlScannerPage() {
  return <ScannerForm buttonLabel="Scan URL" description="Enter the web address as text. This checker inspects its structure but never visits or opens the link." helper="The address is checked without opening it." label="Website address" placeholder="Paste a link, for example: https://example.com" title="Does this link look unusual?" type="Link" />;
}
