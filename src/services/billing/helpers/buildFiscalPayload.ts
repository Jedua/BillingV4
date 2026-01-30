import { IssuePayload } from "../BillingService";
import { normalizeCfdiName } from "./cfdiName";

export function buildFiscalPayload(payload: IssuePayload, taxFiles: any[]) {
  const cerFile = taxFiles.find((f: any) => f.fileType === 0);
  const keyFile = taxFiles.find((f: any) => f.fileType === 1);

  if (!cerFile || !keyFile) {
    throw new Error("❌ No se encontraron archivos .cer y .key en FiscalAPI");
  }

  return {
    versionCode: "4.0",
    series: payload.series || "A",
    folio: payload.folio || "001",
    date: new Date().toISOString(),
    paymentFormCode: payload.paymentForm || "03",
    paymentMethodCode: payload.paymentMethod || "PUE",
    currencyCode: payload.currency || "MXN",
    typeCode: payload.cfdiType || "I",
    expeditionZipCode: process.env.ZIPCODE || "01800",
    exchangeRate: 1,
    exportCode: "01",

    issuer: {
      tin: process.env.TIN!,
      legalName: process.env.LEGALNAME!,
      taxRegimeCode: "601",
      taxCredentials: [
        {
          base64File: cerFile.base64File,
          fileType: 0,
          password: process.env.CREDENTIALS_PASSWORD!,
        },
        {
          base64File: keyFile.base64File,
          fileType: 1,
          password: process.env.CREDENTIALS_PASSWORD!,
        },
      ],
    },

    recipient: {
      tin: payload.customer.rfc,
      legalName: normalizeCfdiName(payload.customer.name, payload.customer.rfc),
      zipCode: payload.customer.address?.zip,
      taxRegimeCode: payload.customer.taxRegime,
      cfdiUseCode: payload.customer.cfdiUse || "G03",
      email: payload.customer.email,
    },

    items: payload.items.map((item, idx) => {

      const priceSinIVA = +(item.unitPrice / 1.16).toFixed(2);
      return {
        itemCode: item.productKey || "81112100",
        itemSku: `SKU-${Date.now()}-${idx}`,
        quantity: item.quantity,
        unitOfMeasurementCode: item.unitCode || "E48",
        unitOfMeasurement: "Unidad de servicio",
        description: item.description,
        unitPrice: priceSinIVA,
        taxObjectCode: "02",
        discount: item.discount || 0,
        itemTaxes: [
          {
            taxCode: "002",
            taxTypeCode: "Tasa",
            taxRate: (0.16).toFixed(6),
            taxFlagCode: "T",
          },
        ],
      };
    }),

    notes: payload.notes,
  };
}
