import dns from "node:dns";
import mongoose from "mongoose";

// mongodb+srv:// URIs require a DNS SRV lookup. On some Windows networks, Node's
// resolver can't reach the system-configured DNS servers for that query even
// though OS-level lookups (nslookup) work fine. Pointing Node at a public
// resolver avoids ECONNREFUSED on the SRV/TXT lookup.
if (process.platform === "win32") {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

export async function connectDB(uri: string): Promise<void> {
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri);
  console.log(`[db] connected to MongoDB (${mongoose.connection.name})`);
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}
