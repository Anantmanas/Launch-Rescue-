import { PageHeader } from "@/components/dashboard/page-header";
import { RepairWizard } from "@/components/wizard/repair-wizard";

export const metadata = {
  title: "New Repair Request",
};

export default function NewRepairPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="New repair"
        title="Tell us what broke"
        description="Four short steps. You can stop and come back at any point."
      />
      <RepairWizard />
    </div>
  );
}
