'use client';
const groups = {
  Product: [['Overview', '/overview'], ['Pricing', '/pricing'], ["What's New", '/whats-new'], ['iOS Mobile App', '/ios-app']],
  Company: [['About Us', '/about-us'], ['Careers', 'https://jobs.ashbyhq.com/fathom.video']],
  Solutions: [['For Sales', '/solutions/sales'], ['For Marketing', '/solutions/marketing'], ['For Customer Success', '/solutions/customer-success'], ['For Teams', '/solutions/teams']],
  Integrations: [['Asana', '/integrations/asana'], ['ChatGPT', '/integrations/chatgpt'], ['Claude', '/integrations/claude'], ['HubSpot', '/integrations/hubspot'], ['Salesforce', '/integrations/salesforce'], ['Zapier', '/integrations/zapier'], ['Public API & MCP', 'https://developers.fathom.ai/'], ['All Integrations', '/integrations']],
  Competitors: [['Competitor Overview', '/vs/others'], ['Fathom vs. Fireflies', '/vs/fireflies'], ['Fathom vs. Granola', '/vs/granola'], ['Fathom vs. Gong', '/vs/gong'], ['Fathom vs. Otter', '/vs/otter'], ['Fathom vs. Read AI', '/vs/read-ai'], ['Fathom vs. ZoomMate', '/vs/zoom'], ["Fathom vs. Google Meet's Gemini", '/vs/google-meet'], ['Fathom vs. Built-In Solutions', '/vs/built-in']],
  Resources: [['Resource Hub', '/resource-hub'], ['Help Center', 'https://help.fathom.video/'], ['Partner Program', '/partner-programs'], ['Launchpad', '/launchpad']]
};
const policies = [['Terms of Service', '/terms'], ['Privacy Policy', '/privacy'], ['Security & Compliance', 'https://trust.fathom.video/'], ['Status', 'https://status.fathom.video/']];
function SourceLink({item, className}) {
  const [label, path] = item;
  return <a className={className} target={path.startsWith('https:') ? '_blank' : undefined} rel={path.startsWith('https:') ? 'noreferrer' : undefined} href={path.startsWith('https:') ? path : `https://www.fathom.ai${path}`}>{label}</a>;
}
function LinkGroup({name}) {
  return <nav className="footer-links" aria-label={name}><div className="footer-title">{name}</div>{groups[name].map(item => <SourceLink key={item[0]} item={item} className="footer-link"/>)}</nav>;
}
export default function App() {
  return <footer className="section-footer"><div className="footer-container">
    <div className="logo-row"><a href="https://www.fathom.ai/" aria-label="Fathom logo link to home page"><img src="https://assets.21st.dev/42nd/studio/01cb2bd846dad0ea46704672659bd4a6d03889444f155d9831fa52e26eaf5981/assets/fathom-logo.svg" alt="Fathom" width="143" height="21"/></a></div>
    <div className="footer-grid">
      <div className="company-column"><LinkGroup name="Product"/><LinkGroup name="Company"/></div>
      <LinkGroup name="Solutions"/><LinkGroup name="Integrations"/><LinkGroup name="Competitors"/><LinkGroup name="Resources"/>
      <a className="try-button" href="https://fathom.video/users/sign_up"><span className="button-text">TRY FATHOM TODAY</span><span className="button-gradient" aria-hidden="true"/></a>
    </div>
    <div className="footer-bottom"><nav className="policy-links" aria-label="Legal">{policies.map(item=><SourceLink key={item[0]} item={item} className="policy-link"/>)}</nav><p className="copyright">Fathom © All Rights Reserved {new Date().getFullYear()}</p></div>
  </div></footer>;
}
