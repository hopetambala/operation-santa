// The guide has no native bridge, remote sign-ups or family attachments.
export const assetData = async () => null;
export const airtableGet = () => {
  throw Error("Airtable is unavailable in the sample.");
};
// The sample uses only Latin characters. Load the smaller original packet face on demand.
export const packetFontUrl = new URL(/* @vite-ignore */ "./NotoSans-Regular.ttf", import.meta.url).href;
