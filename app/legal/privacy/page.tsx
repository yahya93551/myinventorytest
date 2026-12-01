export const metadata = {
  title: 'Privacy Policy | My Inventory',
  description: 'Privacy Policy for My Inventory inventory management system',
};

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold mb-8">Privacy Policy</h1>

      <div className="space-y-8 text-theme-secondary">
        <section>
          <h2 className="text-2xl font-semibold mb-4 text-theme-primary">1. Information We Collect</h2>
          <p className="leading-relaxed mb-4">
            We collect information that you provide directly to us, as well as information collected
            automatically when you use our Service:
          </p>
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li><strong>Account and authentication information:</strong> Email address, name, phone number, authentication identifiers, and account-security records. Password authentication is handled by our authentication provider.</li>
            <li><strong>Business and workspace information:</strong> Business name, address, contact details, settings, team membership, and role information.</li>
            <li><strong>Inventory information:</strong> Product names and details, custom fields, prices, costs, stock levels, categories, and product images you choose to upload.</li>
            <li><strong>Sales and financial records:</strong> Sales, returns, debts, balances, payment references, subscription plan and duration, and payment status.</li>
            <li><strong>Customer information you enter:</strong> Customer names, phone numbers, addresses, and related sales or debt records.</li>
            <li><strong>Payment information:</strong> For EVC Plus subscription checkout, the wallet/account number you submit and payment references and status. Checkout is handled by our payment service and EVC Plus; MyInventory does not ask for your wallet PIN.</li>
            <li><strong>Security and diagnostic information:</strong> IP address, user agent, session and authentication activity, error and performance data, and limited interaction data where diagnostic replay is enabled.</li>
            <li><strong>Device and preference information:</strong> Device type, browser or operating system, and saved app preferences. The mobile app stores authentication session data using platform secure storage on supported native devices.</li>
            <li><strong>Optional photo selection:</strong> If you add a product image, the mobile app opens the system photo picker so you can select the image. The app does not use the camera or microphone for this feature, and it does not request notification access.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4 text-theme-primary">2. How We Use Information</h2>
          <p className="leading-relaxed mb-4">
            We use the information we collect for various purposes, including:
          </p>
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li>Provide, maintain, and improve the Service</li>
            <li>Process transactions and send related information</li>
            <li>Manage accounts, workspaces, team access, and authentication</li>
            <li>Process and verify subscription payments, prevent duplicate charges, and provide payment support</li>
            <li>Send service and account communications; promotional communications only where applicable</li>
            <li>Detect and prevent fraud, abuse, and security incidents</li>
            <li>Comply with legal obligations and enforce agreements</li>
            <li>Monitor service performance and investigate technical errors where diagnostic monitoring is enabled</li>
            <li>Respond to your inquiries and support requests</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4 text-theme-primary">3. Data Retention</h2>
          <p className="leading-relaxed">
            We retain information while it is needed to provide the Service, maintain business records,
            resolve disputes, protect the Service, and meet applicable legal or accounting obligations.
            Retention periods may differ by data type and provider. You may submit an account deletion
            request through our web deletion page or contact support. Requests are manually reviewed;
            submitting a request does not automatically delete an account or workspace, and we do not
            promise an automatic deletion deadline. Some transaction or financial records may need to be
            retained where required by law or for legitimate recordkeeping.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4 text-theme-primary">4. Your Rights (GDPR & Privacy Laws)</h2>
          <p className="leading-relaxed mb-4">
            You have the following rights regarding your personal data:
          </p>
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li><strong>Right to Access:</strong> Request a copy of your personal data</li>
            <li><strong>Right to Rectification:</strong> Correct inaccurate data</li>
            <li><strong>Right to Erasure:</strong> Request deletion, subject to applicable law and review</li>
            <li><strong>Right to Restrict Processing:</strong> Limit how we use your data</li>
            <li><strong>Right to Data Portability:</strong> Export your data in a standard format</li>
            <li><strong>Right to Object:</strong> Object to processing of your data</li>
            <li><strong>Right to Lodge a Complaint:</strong> File complaints with data protection authorities</li>
          </ul>
          <p className="mt-4">
            Depending on your location and applicable law, you may have rights to access, correct, export,
            restrict, object to, or request deletion of personal information. To exercise an applicable
            right, contact us using the information below or{" "}
            <a href="/delete-account" className="text-cyan-600 underline">
              submit an account deletion request on the web
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4 text-theme-primary">5. Data Sharing</h2>
          <p className="leading-relaxed">
            We do not sell your personal information. We share information only as needed to provide and
            secure the Service, process payments, respond to your instructions, or meet legal obligations:
          </p>
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li>Supabase, which provides authentication and database services for account and workspace information</li>
            <li>Upstash Redis, when configured, for temporary authentication codes and related service operations</li>
            <li>Our subscription payment service and EVC Plus to initiate and verify wallet payments; they receive the information needed to process the payment</li>
            <li>Sentry, when configured, for error and performance monitoring. Diagnostic replay may be enabled with text masked and media blocked; technical and interaction data may still be processed.</li>
            <li>Legal authorities when required by law</li>
            <li>Other parties when you direct us to share information or consent to the sharing</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4 text-theme-primary">6. Security</h2>
          <p className="leading-relaxed">
            We use safeguards intended to protect information, including encrypted connections to service
            endpoints, authentication and role-based access controls, security monitoring, and activity
            logging. Native mobile authentication sessions use platform secure storage where supported.
            No method of transmission or storage can be guaranteed completely secure.
          </p>
          <ul className="list-disc list-inside space-y-2 ml-4">
            <li>Encryption of data in transit (HTTPS/TLS)</li>
            <li>Two-factor authentication support</li>
            <li>Access controls and role-based permissions</li>
            <li>Activity logging for relevant workspace actions</li>
          </ul>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4 text-theme-primary">7. Cookies and Tracking</h2>
          <p className="leading-relaxed">
            The web app uses browser storage and cookies as needed to maintain sign-in sessions and remember
            preferences. If diagnostic monitoring is enabled, technical and interaction data may be processed
            as described above. You can control cookies through your browser settings, but disabling storage
            may affect sign-in and other Service features.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4 text-theme-primary">8. International Data Transfers</h2>
          <p className="leading-relaxed">
            Our service providers may process information in countries other than where you reside. The
            privacy protections and transfer mechanisms depend on the provider, your location, and
            applicable law. Contact us for questions about a particular transfer.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4 text-theme-primary">9. Children&apos;s Privacy</h2>
          <p className="leading-relaxed">
            The Service is intended for business users and is not directed to children under 18. If you
            believe a child has provided personal information, contact us so we can review the request and
            take appropriate action.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4 text-theme-primary">10. Changes to This Policy</h2>
          <p className="leading-relaxed">
            We may update this Privacy Policy from time to time. We will notify you of significant changes
            by posting the updated policy on the Service and updating the &quot;Last Updated&quot; date below.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-semibold mb-4 text-theme-primary">11. Contact Us</h2>
          <p className="leading-relaxed mb-4">
            If you have questions about this Privacy Policy or our privacy practices, please contact us:
          </p>
          <div className="p-4 bg-theme-input rounded-lg space-y-2">
            <p><strong>Email:</strong> <a className="text-cyan-600 underline" href="mailto:yahyaweeko@gmail.com">yahyaweeko@gmail.com</a></p>
            <p><strong>WhatsApp:</strong> +252686859656</p>
            <p><strong>Phone:</strong> +252686859656</p>
            <p className="text-sm">Hours: 9 AM - 5 PM GMT+3</p>
          </div>
        </section>

        <div className="text-sm text-gray-500 pt-8 border-t border-theme-input">
          <p>Last Updated: November 29, 2026</p>
        </div>
      </div>
    </div>
  );
}
