import {
  Document,
  Page,
  renderToBuffer,
  Text,
  View,
} from "@react-pdf/renderer";
import { APP_NAME, INK } from "./brand";
import type { Table } from "./exports";
import { formatDateTime } from "./time";

export async function toPdf(table: Table) {
  const widths = table.columns.map((column, i) =>
    Math.min(
      30,
      table.rows.reduce(
        (w, r) => Math.max(w, String(r[i]).length),
        column.length,
      ),
    ),
  );
  const total = widths.reduce((a, b) => a + b, 0);
  const row = (cells: (string | number)[], key: string, header = false) => (
    <View
      key={key}
      fixed={header}
      wrap={false}
      style={{
        flexDirection: "row",
        borderBottomWidth: 0.5,
        borderBottomColor: INK,
        paddingVertical: 3,
      }}
    >
      {cells.map((value, i) => (
        <Text
          key={i}
          style={{
            width: `${(100 * widths[i]) / total}%`,
            paddingRight: 4,
            fontFamily: header ? "Helvetica-Bold" : "Helvetica",
          }}
        >
          {String(value)}
        </Text>
      ))}
    </View>
  );
  return renderToBuffer(
    <Document title={`${APP_NAME}: ${table.name}`}>
      <Page
        size="A4"
        orientation="landscape"
        style={{ padding: 24, fontSize: 7, color: INK }}
      >
        <Text style={{ fontSize: 14, marginBottom: 8 }}>
          {APP_NAME}: {table.name}, {formatDateTime(new Date(), true)}
        </Text>
        {row(table.columns, "header", true)}
        {table.rows.map((cells, i) => row(cells, String(i)))}
      </Page>
    </Document>,
  );
}
