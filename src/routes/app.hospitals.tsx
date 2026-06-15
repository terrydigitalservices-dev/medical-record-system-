import { createFileRoute, Link } from "@tanstack/react-router";
import { useT } from "@/i18n/LanguageProvider";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { setHospitalStatus } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useAuth } from "@/auth/AuthProvider";

export const Route = createFileRoute("/app/hospitals")({
  component: HospitalsPage,
});

function HospitalsPage() {
  const { t } = useT();
  const { hasRole } = useAuth();
  const setStatus = useServerFn(setHospitalStatus);
  const qc = useQueryClient();

  const { data: hospitals = [], isLoading } = useQuery({
    queryKey: ["hospitals-all"],
    queryFn: async () => {
      const { data } = await supabase
        .from("hospitals")
        .select("*")
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const mutate = useMutation({
    mutationFn: async (vars: { hospital_id: string; status: "approved" | "rejected" }) => setStatus({ data: vars }),
    onSuccess: (res) => {
      if (!res.ok) toast.error(res.error);
      else {
        toast.success("OK");
        qc.invalidateQueries({ queryKey: ["hospitals-all"] });
      }
    },
  });

  const downloadDoc = async (path: string) => {
    const { data } = await supabase.storage
      .from("hospital-documents")
      .createSignedUrl(path, 60);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  };

  if (!hasRole("super_admin")) {
    return <p>{t("account_inactive")}</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{t("hospital_approvals")}</h1>

      <Card>
        <CardHeader>
          <CardTitle>{t("hospitals")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p>{t("loading")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th className="py-2">{t("hospital_name")}</th>
                    <th>{t("location")}</th>
                    <th>{t("license_number")}</th>
                    <th>{t("expiry_date")}</th>
                    <th>{t("status")}</th>
                    <th>{t("document")}</th>
                    <th>{t("actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {hospitals.map((h: any) => (
                    <tr key={h.id} className="border-t">
                      <td className="py-2">{h.name}</td>
                      <td>{h.location}</td>
                      <td>{h.license_number}</td>
                      <td>{h.license_expiry}</td>
                      <td>
                        <StatusBadge status={h.status} />
                      </td>
                      <td>
                        {h.document_path ? (
                          <Button size="sm" variant="outline" onClick={() => downloadDoc(h.document_path)}>
                            {t("view")}
                          </Button>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        {h.status === "pending" && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => mutate.mutate({ hospital_id: h.id, status: "approved" })}
                            >
                              {t("approve")}
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => mutate.mutate({ hospital_id: h.id, status: "rejected" })}
                            >
                              {t("reject")}
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatusBadge({ status }: { status: "pending" | "approved" | "rejected" }) {
  const { t } = useT();
  const cls =
    status === "approved"
      ? "bg-success text-success-foreground"
      : status === "rejected"
        ? "bg-destructive text-destructive-foreground"
        : "bg-warning text-warning-foreground";
  return <Badge className={cls}>{t(status)}</Badge>;
}
