import HubScreen from "../../components/nav/HubScreen";

export default function More() {
  return <HubScreen title="All features" subtitle="Everything in FWF, organized by purpose" groupIds={["learn", "practice", "discover", "tools", "overview"]} />;
}