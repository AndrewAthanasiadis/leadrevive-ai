import Workspace from "./account";
export default function Page() {
  return (
    <Workspace
      ai={
        process.env.NODE_ENV === "development" &&
        process.env.ENABLE_LOCAL_AI === "true" &&
        !!process.env.OPENAI_API_KEY
      }
    />
  );
}
