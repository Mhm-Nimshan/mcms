import { FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { documentDownloadUrl } from "@/hooks/use-documents";
import type { FamilyProfile } from "@/lib/types";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(
    value,
  );
}

export function OverviewTab({ family }: { family: FamilyProfile }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Address</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          {family.address ? (
            <>
              <p>{family.address.houseAddress}</p>
              <p className="text-muted-foreground">
                {family.address.gnDivisionName}, {family.address.dsDivision}, {family.address.district}
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">No address on file.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Financials &amp; housing</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          {family.financials ? (
            <>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Monthly income</span>
                <span>{formatCurrency(family.financials.monthlyIncome)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Monthly expenditure</span>
                <span>{formatCurrency(family.financials.monthlyExpenditure)}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span>Disposable income</span>
                <span>{formatCurrency(family.financials.disposableIncome)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Home ownership</span>
                <span>{family.financials.homeOwnership.replace(/_/g, " ")}</span>
              </div>
              <div className="pt-2">
                <span className="text-muted-foreground">Utilities: </span>
                {family.financials.utilities.length > 0
                  ? family.financials.utilities.join(", ")
                  : "None recorded"}
              </div>
              {family.financials.appliances.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {family.financials.appliances.map((a) => (
                    <Badge key={a} variant="secondary">
                      {a}
                    </Badge>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-muted-foreground">No financial profile on file.</p>
          )}
        </CardContent>
      </Card>

      {family.educationRequirements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Education requirements</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {family.educationRequirements.map((req) => (
              <div key={req.id} className="flex items-center justify-between">
                <span>{req.category.replace(/_/g, " ")}</span>
                <div className="flex items-center gap-2">
                  {req.requestedAmount && <span>{formatCurrency(Number(req.requestedAmount))}</span>}
                  <Badge variant={req.isFulfilled ? "success" : "outline"}>
                    {req.isFulfilled ? "Fulfilled" : "Pending"}
                  </Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Documents</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {family.documents.length === 0 && <p className="text-muted-foreground">No documents attached.</p>}
          {family.documents.map((doc) => (
            <a
              key={doc.id}
              href={documentDownloadUrl(doc.id)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 text-primary hover:underline"
            >
              <FileText className="h-4 w-4" />
              {doc.originalFilename}
              <span className="text-xs text-muted-foreground">({doc.category.replace(/_/g, " ")})</span>
            </a>
          ))}
        </CardContent>
      </Card>

      {family.notes && (
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Notes</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">{family.notes}</CardContent>
        </Card>
      )}
    </div>
  );
}
