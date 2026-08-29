/* Study notes for the AWS Solutions Architect – Associate quiz.
 *
 * Loaded as a classic script — it defines the global NOTES, which app.js reads.
 * The contents list, progress strip and read-tracking all derive from this
 * array, so topics can be added or removed freely.
 *
 * Order matters here in a way it does not for the other two files: notes are
 * read front to back within a domain, so keep each domain's entries in the
 * order you would teach them.
 *
 * Shape of an entry:
 *   {
 *     id,                     // stable, referenced by the read-state in localStorage
 *     domain,                 // must be one of DOMAINS in app.js
 *     title,
 *     minutes,                // honest read time, 2-6
 *     body,                   // HTML. Tables go in a <div class="table-scroll">
 *     facts: [ ... ],         // the things the exam actually asks. HTML allowed
 *     trap,                   // optional: the distinction the question writers lean on
 *     source                  // HTML link to the AWS page this derives from
 *   }
 */

const NOTES = [

  /* ══════════════════  Design Secure Architectures  ══════════════════ */

  {
    id: "sec-01",
    domain: "Design Secure Architectures",
    title: "How AWS decides whether a request is allowed",
    minutes: 5,
    body:
      "<p>Nearly every security question on this exam reduces to one thing: given a request, which " +
      "policies applied and what did they say. IAM evaluates a request against every policy that " +
      "touches it and resolves them with a fixed set of rules that never changes.</p>" +
      "<p>The order is worth memorising, because the exam tests it directly:</p>" +
      "<ol>" +
      "<li><strong>An explicit <code>Deny</code> anywhere wins.</strong> Nothing overrides it — not an " +
      "administrator policy, not a resource policy, not being the account root.</li>" +
      "<li>Otherwise, a <strong>Service Control Policy</strong> (from AWS Organizations) must allow " +
      "the action. An SCP never grants permission; it only sets the ceiling of what the account's " +
      "principals <em>could</em> be granted.</li>" +
      "<li>Then a <strong>permissions boundary</strong>, if the principal has one, must also allow it. " +
      "Same idea one level down: a boundary caps a role or user without granting anything.</li>" +
      "<li>Finally an <strong>identity policy</strong> or a <strong>resource policy</strong> must " +
      "contain an explicit <code>Allow</code>.</li>" +
      "<li>If nothing said <code>Allow</code>, the request is denied. This is the <strong>implicit " +
      "deny</strong>, and it is why a brand-new IAM user can do nothing at all.</li>" +
      "</ol>" +
      "<p>The identity-versus-resource distinction is the other half. An <strong>identity policy</strong> " +
      "is attached to a user, group or role and says what that principal may do. A <strong>resource " +
      "policy</strong> is attached to the thing being acted on — an S3 bucket, an SQS queue, a KMS " +
      "key, a Lambda function — and says who may act on it. Within one account, either one allowing " +
      "the call is enough. <em>Across</em> accounts, you need both: the caller's account must allow " +
      "the call out, and the resource's account must allow the call in.</p>" +
      "<p>KMS is the exception people trip over. A KMS key policy must explicitly delegate to IAM " +
      "before an identity policy can grant anything on that key, so a user with " +
      "<code>kms:*</code> in their identity policy still cannot use a key whose key policy does not " +
      "mention their account.</p>" +
      "<p>Policy conditions are where scenario questions hide the answer. <code>aws:SourceIp</code>, " +
      "<code>aws:SourceVpce</code>, <code>aws:PrincipalOrgID</code>, <code>aws:SecureTransport</code> " +
      "and <code>s3:x-amz-server-side-encryption</code> all turn a vague requirement like \"only from " +
      "our network\" or \"only encrypted uploads\" into a single condition key.</p>",
    facts: [
      "An explicit <code>Deny</code> always wins, at every level, with no exceptions.",
      "SCPs and permissions boundaries <strong>never grant</strong> permissions — they only limit what can be granted.",
      "Cross-account access needs an <code>Allow</code> on <strong>both</strong> sides; same-account access needs it on only one.",
      "A KMS key policy must delegate to IAM before identity policies count for that key.",
      "<code>aws:PrincipalOrgID</code> restricts a resource policy to your whole Organization without listing account ids.",
      "Deny unencrypted traffic with a bucket policy condition on <code>aws:SecureTransport: false</code>."
    ],
    trap:
      "<p>\"Which policy type do I use?\" usually resolves on <em>who you are restricting</em>. If the " +
      "requirement names <strong>accounts</strong> (\"no account in the organisation may leave " +
      "eu-west-1\"), it is an <strong>SCP</strong>. If it names a <strong>principal</strong> " +
      "(\"developers may create roles but only ones no more powerful than themselves\"), it is a " +
      "<strong>permissions boundary</strong>. If it names a <strong>resource</strong> (\"only this " +
      "VPC endpoint may read this bucket\"), it is a <strong>resource policy</strong>.</p>",
    source: '<a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html" target="_blank" rel="noopener">Policy evaluation logic</a>'
  },

  {
    id: "sec-02",
    domain: "Design Secure Architectures",
    title: "Roles, not keys",
    minutes: 4,
    body:
      "<p>If an answer option contains the words \"store the access key\", it is almost certainly wrong. " +
      "The exam has one strong opinion about credentials: applications get <strong>IAM roles</strong>, " +
      "which hand out short-lived credentials that rotate automatically, and long-lived access keys " +
      "exist only for the cases where nothing else is possible.</p>" +
      "<p>How a role reaches the code depends on where the code runs:</p>" +
      "<ul>" +
      "<li><strong>EC2</strong> — an <em>instance profile</em> wraps the role and attaches it to the " +
      "instance. Credentials appear on the Instance Metadata Service and the SDK finds them with no " +
      "configuration. Insist on <strong>IMDSv2</strong>, the session-oriented version, because IMDSv1's " +
      "plain <code>GET</code> is what makes a server-side request forgery bug into a credential leak.</li>" +
      "<li><strong>Lambda</strong> — the function's <em>execution role</em>. Note the split: the " +
      "execution role is what the function may do, the function's <em>resource policy</em> is who may " +
      "invoke it.</li>" +
      "<li><strong>ECS</strong> — a <em>task role</em> for the application, and separately a <em>task " +
      "execution role</em> for the agent that pulls the image and writes logs. Questions about a task " +
      "that cannot reach S3 are about the task role; questions about a task that will not start are " +
      "usually about the execution role.</li>" +
      "<li><strong>EKS</strong> — IAM Roles for Service Accounts, or EKS Pod Identity, so permission is " +
      "scoped per pod rather than to the whole node.</li>" +
      "<li><strong>Outside AWS</strong> — <em>IAM Roles Anywhere</em> for workloads with X.509 " +
      "certificates, or OIDC federation for CI systems like GitHub Actions.</li>" +
      "</ul>" +
      "<p><strong>Cross-account access</strong> is the same mechanism. The target account creates a role " +
      "whose <em>trust policy</em> names the source account as principal; the source principal calls " +
      "<code>sts:AssumeRole</code> and gets temporary credentials in the target account. A trust policy " +
      "is a resource policy on the role — it answers \"who may become me\", which is a different " +
      "question from the permissions policy's \"what may I do\".</p>" +
      "<p>Where a third party assumes a role in your account, the trust policy should also require an " +
      "<strong>external ID</strong>. That defends against the confused-deputy problem, where the third " +
      "party is tricked into using its legitimate access on behalf of someone else's account.</p>",
    facts: [
      "EC2 gets a role through an <strong>instance profile</strong>; Lambda through an <strong>execution role</strong>; ECS tasks through a <strong>task role</strong>.",
      "A role's <strong>trust policy</strong> says who may assume it; its <strong>permissions policy</strong> says what it may do.",
      "<code>sts:AssumeRole</code> returns temporary credentials — 15 minutes to 12 hours, one hour by default.",
      "An <strong>external ID</strong> in the trust policy defends third-party access against the confused-deputy problem.",
      "IMDSv2 is session-based and blocks the SSRF path that IMDSv1 leaves open.",
      "ECS has two roles: the <em>task role</em> for the app, the <em>task execution role</em> for pulling images and writing logs."
    ],
    trap:
      "<p><strong>Role chaining</strong> caps the session at one hour regardless of the role's configured " +
      "maximum, which is a real cause of \"the job fails after an hour\" scenarios. And note the " +
      "difference between a role for a <em>service</em> and a <strong>service-linked role</strong> — the " +
      "latter is predefined, owned by the service and cannot be edited, which is the answer when a " +
      "question asks why a role's permissions cannot be changed.</p>",
    source: '<a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles.html" target="_blank" rel="noopener">IAM roles</a>'
  },

  {
    id: "sec-03",
    domain: "Design Secure Architectures",
    title: "Federation: employees, customers and everyone else",
    minutes: 4,
    body:
      "<p>Two audiences, two services, and the exam separates them cleanly.</p>" +
      "<p><strong>Your workforce</strong> — employees who already exist in Active Directory, Okta or " +
      "Entra ID — goes through <strong>IAM Identity Center</strong> (the service formerly called AWS " +
      "SSO). It sits in front of an Organization, maps groups from the external directory to " +
      "<em>permission sets</em>, and gives one sign-in that reaches every account. The right answer to " +
      "\"we have 4,000 staff and 60 accounts, how do we manage access\" is never \"create IAM users\".</p>" +
      "<p><strong>Your customers</strong> — the users of a mobile or web app, potentially millions of " +
      "them, possibly signing in with Google or Apple — goes through <strong>Amazon Cognito</strong>. " +
      "Cognito has two halves that are constantly confused:</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th></th><th>User pool</th><th>Identity pool</th></tr>" +
      "<tr><td>Job</td><td>Authentication — sign-up, sign-in, MFA, password reset</td><td>Authorisation — exchange a token for AWS credentials</td></tr>" +
      "<tr><td>Gives you</td><td>A JWT</td><td>Temporary IAM credentials via STS</td></tr>" +
      "<tr><td>Use when</td><td>The app needs a login and a user directory</td><td>The app must call S3, DynamoDB or another AWS API directly</td></tr>" +
      "</table></div>" +
      "<p>They are frequently used together: the user pool authenticates, the identity pool turns that " +
      "into credentials scoped by an IAM role. An identity pool can also issue credentials to " +
      "<em>unauthenticated</em> guests, which is how an app offers limited read access before sign-in.</p>" +
      "<p>For legacy SAML 2.0 identity providers integrating directly with IAM rather than Identity " +
      "Center, the flow is <code>sts:AssumeRoleWithSAML</code>; for OIDC providers it is " +
      "<code>sts:AssumeRoleWithWebIdentity</code>. Both return temporary credentials, and neither " +
      "creates an IAM user.</p>",
    facts: [
      "<strong>IAM Identity Center</strong> for workforce access across many accounts; <strong>Cognito</strong> for application end users.",
      "Cognito <strong>user pool</strong> = authentication and a user directory. <strong>Identity pool</strong> = AWS credentials.",
      "An identity pool can hand credentials to unauthenticated guest users, scoped by a separate IAM role.",
      "SAML federation uses <code>AssumeRoleWithSAML</code>; social and OIDC logins use <code>AssumeRoleWithWebIdentity</code>.",
      "Identity Center maps directory groups to <strong>permission sets</strong>, which become roles in each member account.",
      "AWS Directory Service (Managed Microsoft AD) is the answer when a <em>workload</em> — not a person — needs real AD, such as an app doing LDAP joins."
    ],
    trap:
      "<p>\"Millions of users\" points at Cognito, not IAM — IAM has a hard limit of <strong>5,000 users " +
      "per account</strong> and was never meant to hold customers. Conversely, if a question describes " +
      "staff signing in to the console across accounts, the answer is Identity Center even though " +
      "Cognito would technically federate too.</p>",
    source: '<a href="https://docs.aws.amazon.com/cognito/latest/developerguide/what-is-amazon-cognito.html" target="_blank" rel="noopener">What is Amazon Cognito</a>'
  },

  {
    id: "sec-04",
    domain: "Design Secure Architectures",
    title: "VPC: subnets, routes and the two firewalls",
    minutes: 6,
    body:
      "<p>A VPC is a private IP range in one Region, divided into subnets that each live in exactly one " +
      "Availability Zone. What makes a subnet <strong>public</strong> is not a setting called \"public\" — " +
      "it is a route in its route table sending <code>0.0.0.0/0</code> to an <strong>internet " +
      "gateway</strong>. Remove that route and the same subnet is private.</p>" +
      "<p>Outbound-only access for private subnets comes from a <strong>NAT gateway</strong>, which lives " +
      "in a <em>public</em> subnet and is referenced by the <em>private</em> subnet's route table. Two " +
      "consequences the exam likes: a NAT gateway is zonal, so high availability means one per AZ with " +
      "each AZ's private subnets routing to their own; and it is charged both per hour and per gigabyte " +
      "processed, which makes it a recurring answer to \"why is this bill so high\".</p>" +
      "<p>Then the two firewalls, which is the single most reliably tested VPC comparison:</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th></th><th>Security group</th><th>Network ACL</th></tr>" +
      "<tr><td>Attaches to</td><td>An ENI — an instance, endpoint, load balancer</td><td>A subnet</td></tr>" +
      "<tr><td>Rules</td><td><strong>Allow only</strong></td><td>Allow <strong>and deny</strong></td></tr>" +
      "<tr><td>State</td><td><strong>Stateful</strong> — a reply to an allowed request is allowed back</td><td><strong>Stateless</strong> — the return traffic needs its own rule</td></tr>" +
      "<tr><td>Evaluation</td><td>All rules, any match allows</td><td>Numbered order, first match wins</td></tr>" +
      "<tr><td>Default</td><td>Deny all inbound, allow all outbound</td><td>The default NACL allows everything</td></tr>" +
      "</table></div>" +
      "<p>Two practical consequences. First, blocking a single malicious IP address <em>must</em> be a " +
      "NACL, because security groups cannot express deny. Second, a stateless NACL needs an inbound rule " +
      "for the <strong>ephemeral port range</strong> (1024–65535) to let responses back in, which is the " +
      "classic cause of \"instances can send but never receive\".</p>" +
      "<p>The elegant idiom the exam expects: a security group rule whose source is <em>another security " +
      "group</em>. The web tier's SG allows 443 from anywhere; the app tier's SG allows 8080 from the " +
      "web tier's SG; the database's SG allows 3306 from the app tier's SG. No IP addresses appear " +
      "anywhere, and the rules stay correct as instances come and go.</p>",
    facts: [
      "A subnet is public because its route table sends <code>0.0.0.0/0</code> to an internet gateway — nothing else.",
      "Security groups are <strong>stateful and allow-only</strong>; NACLs are <strong>stateless and support deny</strong>.",
      "Blocking one specific IP address requires a NACL.",
      "A NAT gateway is per-AZ; one per AZ is what makes it highly available.",
      "A security group can reference another security group as its source — the standard tiered pattern.",
      "An instance needs a <strong>public IP and a route to an IGW</strong> to reach the internet; a private IP alone is not enough.",
      "VPC CIDRs can be <code>/16</code> to <code>/28</code>, and AWS reserves <strong>5 addresses</strong> in every subnet."
    ],
    trap:
      "<p><strong>NAT gateway versus internet gateway</strong>: the NAT gateway allows outbound only, so " +
      "instances behind it can download patches but cannot be reached from the internet. A question " +
      "wanting inbound access to a private instance is asking for a load balancer or a bastion — never " +
      "for a NAT gateway. And a <strong>NAT instance</strong> is the legacy self-managed version; if a " +
      "question mentions needing to disable source/destination checks, it is about a NAT instance.</p>",
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Security.html" target="_blank" rel="noopener">Security groups and network ACLs</a>'
  },

  {
    id: "sec-05",
    domain: "Design Secure Architectures",
    title: "Reaching AWS services without touching the internet",
    minutes: 5,
    body:
      "<p>A private subnet instance calling <code>s3.amazonaws.com</code> resolves a public address and " +
      "goes out through the NAT gateway — over the internet, and billed by the gigabyte. Both facts are " +
      "usually unacceptable, and the fix is a <strong>VPC endpoint</strong>.</p>" +
      "<p>There are two kinds, and the difference is asked constantly:</p>" +
      "<ul>" +
      "<li><strong>Gateway endpoints</strong> exist for exactly two services: <strong>S3 and " +
      "DynamoDB</strong>. They work by adding a prefix-list route to a route table. They are " +
      "<strong>free</strong>, they cannot be reached from on-premises over Direct Connect or VPN, and " +
      "they have no ENI and no security group.</li>" +
      "<li><strong>Interface endpoints</strong> (powered by AWS PrivateLink) exist for almost everything " +
      "else. They place an ENI with a private IP into your subnet and DNS resolves the service name to " +
      "it. They cost per hour and per gigabyte, they <em>can</em> be reached from on-premises, and " +
      "because they are an ENI they carry a security group.</li>" +
      "</ul>" +
      "<p>PrivateLink also works the other way: you can publish your <em>own</em> service behind a Network " +
      "Load Balancer as an endpoint service, and consumers reach it privately from their VPCs. No " +
      "peering, no shared routing, no CIDR overlap to worry about — which is precisely why it is the " +
      "answer for exposing a service to another organisation.</p>" +
      "<p>For VPC-to-VPC connectivity, pick by scale:</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Need</th><th>Answer</th></tr>" +
      "<tr><td>Two VPCs talking</td><td><strong>VPC peering</strong> — cheap, but not transitive and CIDRs must not overlap</td></tr>" +
      "<tr><td>Dozens of VPCs plus on-premises</td><td><strong>Transit Gateway</strong> — a hub, transitive, with route tables for segmentation</td></tr>" +
      "<tr><td>Expose one service to consumers</td><td><strong>PrivateLink</strong> — no network merge at all</td></tr>" +
      "<tr><td>Share subnets across accounts</td><td><strong>VPC sharing</strong> via AWS RAM</td></tr>" +
      "</table></div>" +
      "<p>Peering being <strong>non-transitive</strong> is the fact most often tested: if A peers with B " +
      "and B peers with C, A still cannot reach C. Full mesh grows as n(n−1)/2, which is the argument " +
      "for Transit Gateway the moment the number of VPCs stops being small.</p>",
    facts: [
      "<strong>Gateway endpoints: S3 and DynamoDB only</strong>, route-table based, and free.",
      "<strong>Interface endpoints</strong> are ENIs, cost per hour and per GB, and carry a security group.",
      "Only interface endpoints are reachable from on-premises over Direct Connect or VPN.",
      "VPC peering is <strong>not transitive</strong> and forbids overlapping CIDRs.",
      "Transit Gateway is the hub-and-spoke answer at scale, and supports route tables for isolating environments.",
      "PrivateLink exposes your own service via an NLB without joining the two networks.",
      "An endpoint policy can restrict which buckets or tables an endpoint may reach."
    ],
    trap:
      "<p>Cost questions and security questions land on the same answer here, so read what is being " +
      "asked. \"Traffic must not traverse the internet\" and \"our NAT gateway data-processing charge is " +
      "enormous\" are both solved by a gateway endpoint for S3 — but if the question involves " +
      "on-premises servers reaching S3 privately, a gateway endpoint <em>will not work</em> and the " +
      "answer is an interface endpoint.</p>",
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/privatelink/concepts.html" target="_blank" rel="noopener">AWS PrivateLink concepts</a>'
  },

  {
    id: "sec-06",
    domain: "Design Secure Architectures",
    title: "Encryption at rest and what KMS actually does",
    minutes: 5,
    body:
      "<p>Almost every AWS storage and database service encrypts at rest with a checkbox, and the key " +
      "behind that checkbox comes from <strong>AWS KMS</strong>. What the exam wants is the difference " +
      "between the kinds of key and the consequences of each.</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Key type</th><th>Who controls it</th><th>Notable</th></tr>" +
      "<tr><td>AWS owned</td><td>AWS, shared across customers</td><td>Invisible to you, free, no audit trail</td></tr>" +
      "<tr><td>AWS managed (<code>aws/s3</code>)</td><td>The service, in your account</td><td>Free, rotates annually, key policy not editable</td></tr>" +
      "<tr><td>Customer managed</td><td>You</td><td>Your key policy, your rotation, CloudTrail on every use, ~$1/month</td></tr>" +
      "<tr><td>Imported / custom key store</td><td>You, externally</td><td>Bring your own material, or back it with CloudHSM</td></tr>" +
      "</table></div>" +
      "<p>If a requirement mentions <em>controlling who can use the key</em>, <em>auditing key usage</em>, " +
      "<em>rotating on your own schedule</em>, or <em>revoking access to data by disabling the key</em>, " +
      "it is asking for a <strong>customer managed key</strong>. Those four capabilities are exactly what " +
      "an AWS managed key does not give you.</p>" +
      "<p>KMS never encrypts your data directly — it has a 4 KB limit on direct encryption. Instead it " +
      "does <strong>envelope encryption</strong>: <code>GenerateDataKey</code> returns a data key in both " +
      "plaintext and encrypted form, the service encrypts your object with the plaintext copy, discards " +
      "it from memory, and stores the encrypted copy alongside the object. Decryption reverses it. This " +
      "is why S3 can encrypt a 5 TB object with a KMS key that can only handle 4 KB.</p>" +
      "<p>S3's options are worth knowing by name because they are used as distractors for each other:</p>" +
      "<ul>" +
      "<li><strong>SSE-S3</strong> — AWS-managed keys, on by default for every new object since 2023.</li>" +
      "<li><strong>SSE-KMS</strong> — a KMS key, with an audit trail and access control. Enable <strong>S3 " +
      "Bucket Keys</strong> to cut KMS request charges by up to 99% on high-volume buckets.</li>" +
      "<li><strong>DSSE-KMS</strong> — two layers, for regulated workloads that mandate it.</li>" +
      "<li><strong>SSE-C</strong> — you supply the key on every request and AWS stores none of it. Lose the " +
      "key and the data is gone.</li>" +
      "</ul>" +
      "<p>Two operational facts that appear as whole questions: an unencrypted EBS volume cannot be " +
      "encrypted in place — you snapshot it, copy the snapshot with encryption enabled, and restore. " +
      "Encrypting an existing RDS instance follows the same shape: snapshot, copy encrypted, restore.</p>",
    facts: [
      "Use a <strong>customer managed key</strong> when the requirement is control, audit, custom rotation or revocation.",
      "KMS encrypts at most 4 KB directly — everything larger uses <strong>envelope encryption</strong> via <code>GenerateDataKey</code>.",
      "Automatic rotation of a customer managed key is annual and keeps old material so old ciphertext still decrypts.",
      "<strong>S3 Bucket Keys</strong> cut SSE-KMS request costs dramatically on high-request buckets.",
      "EBS and RDS cannot be encrypted in place: snapshot → copy with encryption → restore.",
      "A KMS multi-Region key is the answer when encrypted data is replicated across Regions.",
      "CloudHSM is the answer when the requirement is <em>single-tenant, FIPS 140-3 Level 3, you hold the keys</em>."
    ],
    trap:
      "<p><strong>KMS versus CloudHSM</strong>: KMS is multi-tenant, managed, and integrated with every " +
      "AWS service. CloudHSM is a dedicated hardware appliance in your VPC that AWS cannot access — " +
      "choose it only when a question demands single-tenancy, FIPS 140-3 Level 3, or the ability to run " +
      "your own PKCS#11 workloads. If the question just says \"encrypt with our own keys\", that is a " +
      "customer managed KMS key, not CloudHSM.</p>",
    source: '<a href="https://docs.aws.amazon.com/kms/latest/developerguide/concepts.html" target="_blank" rel="noopener">AWS KMS concepts</a>'
  },

  {
    id: "sec-07",
    domain: "Design Secure Architectures",
    title: "Encryption in transit and where certificates live",
    minutes: 3,
    body:
      "<p><strong>AWS Certificate Manager</strong> issues public TLS certificates free, renews them " +
      "automatically, and never lets you export the private key. That last point is the whole basis of " +
      "the exam's certificate questions: because the key cannot leave, an ACM public certificate can " +
      "only be attached to services that terminate TLS on AWS's side — <strong>Application and Network " +
      "Load Balancers, CloudFront, API Gateway, App Runner</strong>. You cannot install one on an EC2 " +
      "instance.</p>" +
      "<p>If a certificate genuinely must live on an instance or on-premises, the answer is <strong>ACM " +
      "Private CA</strong>, which does issue exportable certificates, or a certificate bought elsewhere " +
      "and imported. Imported certificates do <em>not</em> renew automatically, which is why \"our " +
      "certificate expired and took the site down\" scenarios end with \"migrate to an ACM-issued " +
      "certificate\".</p>" +
      "<p>One Region rule catches people every time: a certificate used by <strong>CloudFront must be " +
      "requested in us-east-1</strong>, regardless of where anything else lives. A certificate for an " +
      "ALB must be in the ALB's own Region.</p>" +
      "<p>Where TLS terminates shapes what you can do with the traffic:</p>" +
      "<ul>" +
      "<li>Terminate at the <strong>ALB</strong> and it can read the HTTP request, so host and path " +
      "routing, WAF inspection and the <code>X-Forwarded-For</code> header all work. Re-encrypt to the " +
      "targets if the requirement says end-to-end.</li>" +
      "<li>Terminate at the <strong>NLB</strong> and you get TLS offload at layer 4, no header " +
      "inspection.</li>" +
      "<li><strong>Pass through</strong> a TCP listener on an NLB and TLS terminates on the instance — " +
      "the answer when the requirement is that AWS never sees plaintext, or when the application does " +
      "mutual TLS.</li>" +
      "</ul>" +
      "<p>Some services encrypt in transit whether or not you ask: anything reached over an HTTPS API " +
      "endpoint. \"Enforce encryption in transit\" for S3 means denying requests where " +
      "<code>aws:SecureTransport</code> is <code>false</code> in the bucket policy.</p>",
    facts: [
      "ACM public certificates are free and auto-renewing, but the private key <strong>cannot be exported</strong>.",
      "A CloudFront certificate must be requested in <strong>us-east-1</strong>; an ALB certificate in the ALB's Region.",
      "You cannot install an ACM public certificate on EC2 — use ACM Private CA or an imported certificate.",
      "Imported certificates do not auto-renew.",
      "End-to-end encryption through an ALB means an HTTPS listener <em>and</em> HTTPS to the targets.",
      "Enforce HTTPS on S3 with a bucket policy denying <code>aws:SecureTransport: false</code>."
    ],
    trap:
      "<p>\"Encrypt in transit\" and \"end-to-end encryption\" are different requirements. An HTTPS " +
      "listener on an ALB satisfies the first and not the second — the hop from load balancer to " +
      "instance is plaintext unless the target group also uses HTTPS. If the question says traffic must " +
      "be encrypted <em>all the way to the instance</em>, look for the option that changes the backend " +
      "protocol too.</p>",
    source: '<a href="https://docs.aws.amazon.com/acm/latest/userguide/acm-services.html" target="_blank" rel="noopener">Services integrated with ACM</a>'
  },

  {
    id: "sec-08",
    domain: "Design Secure Architectures",
    title: "Secrets: two services, one recurring question",
    minutes: 3,
    body:
      "<p>A database password hard-coded in an application is the setup for a whole family of exam " +
      "questions, and there are exactly two acceptable answers.</p>" +
      "<p><strong>AWS Secrets Manager</strong> stores secrets, encrypts them with KMS, and — the reason " +
      "it exists — <strong>rotates them automatically</strong> using a Lambda function. For RDS, Aurora, " +
      "Redshift and DocumentDB the rotation function is provided, so rotating a database credential on a " +
      "schedule is a configuration choice rather than a project. It also supports cross-Region " +
      "replication of secrets, which matters for multi-Region applications. It costs about $0.40 per " +
      "secret per month plus API calls.</p>" +
      "<p><strong>Systems Manager Parameter Store</strong> stores configuration and, with " +
      "<code>SecureString</code>, secrets encrypted by KMS. Standard parameters are <strong>free</strong> " +
      "and there are a lot of them. What it does not do is rotate anything for you.</p>" +
      "<p>So the rule is short: <strong>if the question says rotation, it is Secrets Manager. If it says " +
      "cost, or it is plain configuration, it is Parameter Store.</strong> Both integrate with IAM for " +
      "access control and both are read at runtime rather than baked into an AMI or a container image.</p>" +
      "<p>Note the neighbouring facts that get used as distractors. Lambda <strong>environment " +
      "variables</strong> are encrypted at rest but are visible to anyone with " +
      "<code>lambda:GetFunctionConfiguration</code> — fine for a feature flag, wrong for a password. " +
      "<strong>AWS Systems Manager Session Manager</strong> is not a secrets service at all: it is the " +
      "answer to \"shell access to a private instance without a bastion, an open port 22 or an SSH " +
      "key\", and it logs the whole session to S3 or CloudWatch Logs.</p>",
    facts: [
      "<strong>Rotation ⇒ Secrets Manager.</strong> It has built-in rotation for RDS, Aurora, Redshift and DocumentDB.",
      "Parameter Store <code>SecureString</code> is encrypted by KMS and standard parameters are free, but it does not rotate.",
      "Secrets Manager can replicate a secret to other Regions.",
      "Lambda environment variables are readable through the API — not a place for credentials.",
      "Session Manager gives shell access with no bastion, no inbound port and no SSH key, and logs the session.",
      "Both services are read at runtime by the application's IAM role — never embedded in an image."
    ],
    trap:
      "<p>Watch for questions that mention rotation only in passing but are really about cost: \"the most " +
      "cost-effective way to store 10,000 configuration values\" is Parameter Store even though Secrets " +
      "Manager could hold them. The reverse also happens — an option offering \"Parameter Store with a " +
      "scheduled Lambda to rotate\" is technically buildable, so pick Secrets Manager on the grounds " +
      "that it is managed, which is what the exam means by \"least operational overhead\".</p>",
    source: '<a href="https://docs.aws.amazon.com/secretsmanager/latest/userguide/intro.html" target="_blank" rel="noopener">AWS Secrets Manager</a>'
  },

  {
    id: "sec-09",
    domain: "Design Secure Architectures",
    title: "S3 access control, and how buckets leak",
    minutes: 5,
    body:
      "<p>S3 has accumulated four overlapping mechanisms for controlling access, and knowing which one a " +
      "scenario wants is worth several marks.</p>" +
      "<ul>" +
      "<li><strong>Block Public Access</strong> — a switch at the account and bucket level that overrides " +
      "everything else. On by default for new buckets. If a question says a bucket \"must never become " +
      "public\", this is the control, and it is the answer regardless of what the bucket policy says.</li>" +
      "<li><strong>Bucket policies</strong> — the resource policy. This is where cross-account access, " +
      "VPC-endpoint restrictions, encryption requirements and HTTPS enforcement all live.</li>" +
      "<li><strong>IAM policies</strong> — what your own principals may do, expressed on the identity side.</li>" +
      "<li><strong>ACLs</strong> — the legacy per-object mechanism. AWS now recommends disabling them via " +
      "<em>Object Ownership: bucket owner enforced</em>, which also solves the old problem of a " +
      "cross-account upload leaving an object its own bucket owner could not read.</li>" +
      "</ul>" +
      "<p>Two patterns come up so often they are worth treating as vocabulary:</p>" +
      "<p><strong>Presigned URLs</strong> give a specific person time-limited access to one object without " +
      "any AWS identity. The application generates the URL with its own credentials; the URL carries the " +
      "signature and an expiry. This is the answer to \"let a customer download their invoice\" and to " +
      "\"let a browser upload directly to S3 without proxying through our servers\".</p>" +
      "<p><strong>Origin Access Control</strong> is how a CloudFront distribution reads a bucket that is " +
      "otherwise entirely private. The bucket policy allows only the distribution, so no one can bypass " +
      "CloudFront by hitting the S3 URL directly. OAC replaced Origin Access Identity — OAI still works " +
      "but is legacy, and OAC is the one that supports SSE-KMS and all Regions.</p>" +
      "<p>Where data must be immutable rather than merely protected, the answer is <strong>S3 Object " +
      "Lock</strong> in <em>compliance mode</em>, which prevents deletion by anyone including the root " +
      "user for the retention period. <em>Governance mode</em> allows a specially privileged user to " +
      "override — which makes it the wrong answer whenever a question mentions a regulator, WORM or " +
      "\"not even an administrator\". Object Lock requires versioning to be enabled.</p>",
    facts: [
      "<strong>Block Public Access</strong> overrides bucket policies and ACLs, and is on by default.",
      "Presigned URLs give temporary access to one object with no AWS identity, and carry the generator's permissions.",
      "<strong>Origin Access Control</strong> keeps the bucket private and only lets CloudFront read it; OAI is its legacy predecessor.",
      "Object Lock <strong>compliance mode</strong> cannot be overridden by anyone, including root. Governance mode can.",
      "Object Lock requires <strong>versioning</strong>.",
      "Disabling ACLs with <em>bucket owner enforced</em> fixes cross-account uploads the bucket owner cannot read.",
      "S3 Access Points give each application its own endpoint and policy on a shared bucket."
    ],
    trap:
      "<p>Versioning protects against overwrite and delete, but a delete <em>marker</em> is still a delete " +
      "to anyone reading. If the requirement is that data cannot be destroyed at all, versioning alone is " +
      "not enough — you want Object Lock, and possibly MFA Delete. And note that versioning cannot be " +
      "turned off once enabled, only suspended.</p>",
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-best-practices.html" target="_blank" rel="noopener">S3 security best practices</a>'
  },

  {
    id: "sec-10",
    domain: "Design Secure Architectures",
    title: "Detection, logging and the edge",
    minutes: 5,
    body:
      "<p>The security services divide neatly by the question they answer, and the exam tests the " +
      "division rather than the detail.</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Question</th><th>Service</th></tr>" +
      "<tr><td>Who called which API, when?</td><td><strong>CloudTrail</strong></td></tr>" +
      "<tr><td>Is this resource configured the way policy says, and what changed?</td><td><strong>AWS Config</strong></td></tr>" +
      "<tr><td>Is something malicious happening right now?</td><td><strong>GuardDuty</strong></td></tr>" +
      "<tr><td>Do my EC2 instances and images have known CVEs?</td><td><strong>Inspector</strong></td></tr>" +
      "<tr><td>Is there personal data in my S3 buckets?</td><td><strong>Macie</strong></td></tr>" +
      "<tr><td>Show me all of the above in one place, scored against a standard</td><td><strong>Security Hub</strong></td></tr>" +
      "<tr><td>Who has access to what they should not?</td><td><strong>IAM Access Analyzer</strong></td></tr>" +
      "<tr><td>Which packets flowed where?</td><td><strong>VPC Flow Logs</strong></td></tr>" +
      "</table></div>" +
      "<p>The pairings the exam leans on: <strong>CloudTrail is who did what; Config is what it looks like " +
      "now and how it changed</strong>. \"Prove compliance over time\" and \"alert when a security group " +
      "opens 0.0.0.0/0 on port 22 and fix it automatically\" are both Config, the second using a " +
      "remediation action. \"Find who deleted the bucket\" is CloudTrail.</p>" +
      "<p>GuardDuty is worth knowing precisely because its detection is agentless: it reads CloudTrail " +
      "events, VPC Flow Logs and DNS logs, so \"detect compromised instances without deploying anything\" " +
      "is always GuardDuty. Inspector, by contrast, is about <em>vulnerabilities</em> — unpatched " +
      "software — not about active attacks.</p>" +
      "<p>At the edge, three services stack. <strong>Shield Standard</strong> is free, automatic, and " +
      "covers common layer 3 and 4 attacks. <strong>Shield Advanced</strong> adds 24/7 response, cost " +
      "protection against scaling charges during an attack, and layer 7 protection — it is the answer " +
      "when a question mentions a DDoS response team or reimbursement. <strong>AWS WAF</strong> filters " +
      "layer 7: SQL injection, cross-site scripting, rate limiting, geographic blocking, and bot control. " +
      "WAF attaches to CloudFront, an ALB, API Gateway, AppSync or Cognito — <strong>never to an " +
      "NLB</strong>, which is a layer 4 device.</p>" +
      "<p>For a genuinely centralised firewall — deep packet inspection, domain filtering, intrusion " +
      "prevention across a whole VPC — the answer is <strong>AWS Network Firewall</strong>, and " +
      "<strong>Firewall Manager</strong> is what applies WAF, Shield and security group rules " +
      "consistently across every account in an Organization.</p>",
    facts: [
      "<strong>CloudTrail = who did what. Config = what it looks like and what changed.</strong>",
      "GuardDuty is agentless threat detection from CloudTrail, Flow Logs and DNS logs.",
      "Inspector finds software vulnerabilities and CVEs; Macie finds sensitive data in S3.",
      "WAF attaches to CloudFront, ALB, API Gateway, AppSync and Cognito — <strong>not to an NLB</strong>.",
      "Shield Advanced adds cost protection and a response team; Shield Standard is free and automatic.",
      "A CloudTrail organisation trail plus a central S3 bucket is the standard multi-account audit answer.",
      "Enable <strong>log file validation</strong> to prove CloudTrail logs were not tampered with."
    ],
    trap:
      "<p>Rate-limiting a specific attacking IP has three plausible-looking answers. A <strong>NACL</strong> " +
      "blocks an IP at the subnet, bluntly and with a rule limit. <strong>WAF</strong> does rate-based " +
      "rules and pattern matching at layer 7, and is the answer for application-layer floods. " +
      "<strong>Shield Advanced</strong> is for volumetric attacks large enough to need AWS's help. Match " +
      "the layer the question describes.</p>",
    source: '<a href="https://docs.aws.amazon.com/whitepapers/latest/aws-security-incident-response-guide/aws-security-incident-response-guide.html" target="_blank" rel="noopener">AWS Security Incident Response Guide</a>'
  },

  /* ══════════════════  Design Resilient Architectures  ══════════════════ */

  {
    id: "res-01",
    domain: "Design Resilient Architectures",
    title: "What \"highly available\" means, and what disaster recovery costs",
    minutes: 5,
    body:
      "<p>The exam uses two words that sound similar and mean different things. <strong>High " +
      "availability</strong> is surviving the loss of a component without an outage — normally by " +
      "spreading across <strong>Availability Zones</strong> within one Region. <strong>Disaster " +
      "recovery</strong> is surviving the loss of a whole Region, and it always involves a second " +
      "Region and a deliberate decision about how much you will pay for how fast a recovery.</p>" +
      "<p>Two numbers drive every DR question:</p>" +
      "<ul>" +
      "<li><strong>RPO</strong> — recovery <em>point</em> objective. How much data you can afford to " +
      "lose, measured backwards from the failure. Governed by how often you replicate or back up.</li>" +
      "<li><strong>RTO</strong> — recovery <em>time</em> objective. How long you can be down. Governed by " +
      "how much infrastructure is already running.</li>" +
      "</ul>" +
      "<p>AWS names four strategies, and a question that states an RTO or RPO is almost always asking you " +
      "to pick between them:</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Strategy</th><th>Running in DR Region</th><th>RTO / RPO</th><th>Cost</th></tr>" +
      "<tr><td><strong>Backup and restore</strong></td><td>Nothing — just data</td><td>Hours</td><td>Lowest</td></tr>" +
      "<tr><td><strong>Pilot light</strong></td><td>Data replicating, core services off</td><td>Tens of minutes</td><td>Low</td></tr>" +
      "<tr><td><strong>Warm standby</strong></td><td>A scaled-down but <em>working</em> copy</td><td>Minutes</td><td>Medium</td></tr>" +
      "<tr><td><strong>Multi-site active/active</strong></td><td>Full capacity, serving traffic</td><td>Near zero</td><td>Highest</td></tr>" +
      "</table></div>" +
      "<p>The distinction between pilot light and warm standby is the one that decides questions: in a " +
      "pilot light the application tier is <em>not running</em> — databases replicate, but servers must " +
      "be started before anything works. A warm standby is running and could take traffic right now, " +
      "just not all of it. So \"a scaled-down copy handling a fraction of traffic\" is warm standby, and " +
      "\"replicated data and AMIs ready to launch\" is pilot light.</p>" +
      "<p>Underneath all of it: design so any single component can vanish. Stateless application servers " +
      "behind a load balancer in an Auto Scaling group across at least two AZs, session state in " +
      "ElastiCache or DynamoDB rather than on the instance, a Multi-AZ database, and static assets in " +
      "S3. Almost every \"make this resilient\" question is asking you to spot which one of those five is " +
      "missing from the described architecture.</p>",
    facts: [
      "<strong>RPO = data loss tolerance</strong> (drives replication frequency). <strong>RTO = downtime tolerance</strong> (drives what is running).",
      "Pilot light: data replicates, servers are <em>off</em>. Warm standby: a scaled-down copy is <em>running</em>.",
      "Multi-AZ is high availability within a Region. Multi-Region is disaster recovery.",
      "Near-zero RTO and RPO means active/active, and means paying for full capacity twice.",
      "An AZ is one or more discrete data centres; every Region has at least three.",
      "Statelessness is the precondition for everything else — session state must live outside the instance."
    ],
    trap:
      "<p>\"Highly available\" in a question does <em>not</em> imply multi-Region. Multi-AZ is the default " +
      "reading, and it is cheaper, simpler and has no data-transfer or latency penalty. Only reach for a " +
      "second Region when the question actually names a regional outage, a geographic requirement or an " +
      "RTO that survives one.</p>",
    source: '<a href="https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html" target="_blank" rel="noopener">Disaster recovery options in the cloud</a>'
  },

  {
    id: "res-02",
    domain: "Design Resilient Architectures",
    title: "Which load balancer, and why",
    minutes: 5,
    body:
      "<p>Three load balancers, and the exam expects you to pick between them from one or two words in " +
      "the scenario.</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th></th><th>Application LB</th><th>Network LB</th><th>Gateway LB</th></tr>" +
      "<tr><td>Layer</td><td>7 (HTTP/HTTPS)</td><td>4 (TCP/UDP/TLS)</td><td>3 (GENEVE)</td></tr>" +
      "<tr><td>Routes on</td><td>Host, path, header, query string, method, source IP</td><td>Protocol and port only</td><td>Transparently, to appliances</td></tr>" +
      "<tr><td>IP address</td><td>DNS name, changes</td><td><strong>Static IP per AZ</strong>, Elastic IP supported</td><td>Endpoint</td></tr>" +
      "<tr><td>Notable</td><td>WAF, Cognito auth, redirects, fixed responses, sticky sessions</td><td>Millions of req/s, ultra-low latency, preserves source IP, PrivateLink</td><td>Firewalls and IDS/IPS fleets</td></tr>" +
      "</table></div>" +
      "<p>The decision rules that actually get tested:</p>" +
      "<ul>" +
      "<li>Routing by <strong>URL path or hostname</strong> (<code>/api</code> to one target group, " +
      "<code>/images</code> to another) — only an ALB can do it.</li>" +
      "<li>A requirement for a <strong>static IP address</strong> or an Elastic IP, usually because a " +
      "client's firewall allowlists addresses — NLB.</li>" +
      "<li><strong>UDP</strong>, or extreme throughput, or single-digit-millisecond latency — NLB.</li>" +
      "<li>Fronting a <strong>PrivateLink</strong> endpoint service — NLB.</li>" +
      "<li>Inserting a third-party <strong>virtual firewall</strong> into the traffic path — GWLB.</li>" +
      "<li><strong>WAF</strong> is needed — ALB (or CloudFront or API Gateway), never NLB.</li>" +
      "</ul>" +
      "<p>Both ALB and NLB are inherently multi-AZ, and enabling <strong>cross-zone load balancing</strong> " +
      "spreads traffic evenly across all registered targets regardless of AZ. It is on by default for " +
      "the ALB and off by default for the NLB — a detail that explains \"why is one AZ's fleet " +
      "overloaded\" scenarios.</p>" +
      "<p><strong>Health checks</strong> are what make a load balancer a resilience mechanism rather than " +
      "a traffic splitter. A failing target is removed from rotation; if the target is in an Auto Scaling " +
      "group configured to use ELB health checks, it is also terminated and replaced. Configuring the ASG " +
      "with <em>EC2</em> health checks instead means an instance whose application has crashed but whose " +
      "hardware is fine will sit there failing forever — a favourite scenario.</p>",
    facts: [
      "Path- and host-based routing means <strong>ALB</strong>.",
      "Static IP, Elastic IP, UDP, or PrivateLink means <strong>NLB</strong>.",
      "Third-party firewall or IDS appliances mean <strong>Gateway Load Balancer</strong>.",
      "Cross-zone load balancing is <strong>on by default for ALB, off for NLB</strong>.",
      "Set the Auto Scaling group to <strong>ELB health checks</strong> so an unhealthy app gets replaced, not just an unhealthy instance.",
      "An ALB can authenticate users against Cognito or an OIDC provider before traffic reaches the target.",
      "NLB preserves the client source IP; an ALB passes it in <code>X-Forwarded-For</code>."
    ],
    trap:
      "<p><strong>Global Accelerator versus a load balancer.</strong> Both give you static IPs, so the " +
      "words alone do not decide it. Global Accelerator gives two <em>anycast</em> IPs that route users " +
      "over the AWS backbone to the nearest healthy Region, so it is the answer for multi-Region " +
      "failover and non-HTTP global latency. An NLB is regional. And note that Global Accelerator, " +
      "unlike CloudFront, does not cache — it is for TCP/UDP acceleration, not content delivery.</p>",
    source: '<a href="https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/what-is-load-balancing.html" target="_blank" rel="noopener">Elastic Load Balancing</a>'
  },

  {
    id: "res-03",
    domain: "Design Resilient Architectures",
    title: "Auto Scaling: replacement first, capacity second",
    minutes: 4,
    body:
      "<p>An Auto Scaling group is described as a scaling mechanism, but the exam cares at least as much " +
      "about it as a <strong>self-healing</strong> mechanism. A group with minimum, desired and maximum " +
      "all set to 1 does not scale at all — and it still replaces the instance if it dies, which is " +
      "sometimes exactly the answer.</p>" +
      "<p>Scaling policies, in the order the exam prefers them:</p>" +
      "<ul>" +
      "<li><strong>Target tracking</strong> — \"keep average CPU at 60%\" or \"keep requests per target at " +
      "1,000\". Simplest, and the default right answer when a question does not specify anything unusual.</li>" +
      "<li><strong>Step scaling</strong> — different responses at different alarm breach sizes. Use when " +
      "the reaction needs to be proportional.</li>" +
      "<li><strong>Scheduled scaling</strong> — capacity by the clock. The answer whenever a question " +
      "mentions a <em>predictable</em> pattern: business hours, a batch window, a known sale.</li>" +
      "<li><strong>Predictive scaling</strong> — machine learning on historical load, provisioning " +
      "<em>ahead</em> of a recurring cycle. The answer when the complaint is that scaling reacts too " +
      "late every morning.</li>" +
      "</ul>" +
      "<p>Two configuration details are asked directly. <strong>Launch templates</strong> supersede launch " +
      "configurations and are required for anything modern — mixed instance types, Spot alongside " +
      "On-Demand, versioning. <strong>Lifecycle hooks</strong> pause an instance in " +
      "<code>Pending:Wait</code> or <code>Terminating:Wait</code> so you can run something first: " +
      "installing software, or draining connections and copying logs off before termination.</p>" +
      "<p><strong>Warm pools</strong> keep pre-initialised instances stopped and ready, which cuts the " +
      "time to serve traffic for applications with long boot times — the answer when a question says " +
      "scaling works but takes fifteen minutes to become useful.</p>" +
      "<p>Termination protection of the useful kind comes from understanding the default termination " +
      "policy: the ASG balances across AZs first, then picks the instance with the oldest launch " +
      "template or configuration, then the one closest to the next billing hour. Where specific instances " +
      "must survive, use <em>instance scale-in protection</em>.</p>",
    facts: [
      "An ASG replaces failed instances even with a fixed size — it is a self-healing mechanism first.",
      "<strong>Target tracking</strong> is the default answer; <strong>scheduled</strong> for known patterns; <strong>predictive</strong> for recurring cycles where reaction is too slow.",
      "Launch <em>templates</em> are required for mixed instance policies and Spot; launch <em>configurations</em> are legacy.",
      "<strong>Lifecycle hooks</strong> run work before an instance enters or leaves service.",
      "<strong>Warm pools</strong> cut the start-up time of instances that take a long time to boot.",
      "A cooldown period stops the group reacting again before the last change has taken effect.",
      "Combine an ASG with ELB health checks so an instance failing its application health check is replaced."
    ],
    trap:
      "<p><strong>Auto Scaling groups scale EC2. They do not scale anything else.</strong> Scaling DynamoDB, " +
      "Aurora replicas, ECS services or Lambda concurrency is <strong>Application Auto Scaling</strong> — " +
      "a different service with a similar name. If a question offers \"an Auto Scaling group\" as the way " +
      "to scale a DynamoDB table, that option is wrong on its face.</p>",
    source: '<a href="https://docs.aws.amazon.com/autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html" target="_blank" rel="noopener">Amazon EC2 Auto Scaling</a>'
  },

  {
    id: "res-04",
    domain: "Design Resilient Architectures",
    title: "Decoupling with SQS",
    minutes: 5,
    body:
      "<p>The single most common architectural fix on this exam: a producer talks straight to a consumer, " +
      "the consumer falls behind or fails, and work is lost. Put a queue between them. The producer " +
      "writes and moves on, the consumer reads at its own pace, and a consumer failure delays work " +
      "rather than destroying it.</p>" +
      "<p>Two queue types:</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th></th><th>Standard</th><th>FIFO</th></tr>" +
      "<tr><td>Order</td><td>Best effort</td><td><strong>Strictly preserved</strong> per message group</td></tr>" +
      "<tr><td>Delivery</td><td><strong>At least once</strong> — duplicates happen</td><td>Exactly once</td></tr>" +
      "<tr><td>Throughput</td><td>Effectively unlimited</td><td>300 msg/s, or 3,000 batched; higher with high-throughput mode</td></tr>" +
      "</table></div>" +
      "<p>Because standard queues can deliver a message twice, <strong>consumers must be " +
      "idempotent</strong> — processing the same message again must be harmless. That is the design " +
      "answer to \"duplicate charges appeared\"; the alternative answer is a FIFO queue with a " +
      "deduplication ID.</p>" +
      "<p>The mechanics that carry their own questions:</p>" +
      "<ul>" +
      "<li><strong>Visibility timeout</strong> — how long a received message is hidden from other " +
      "consumers. Default 30 seconds, maximum 12 hours. Too short and a slow job gets processed twice by " +
      "a second consumer; that symptom, \"messages are being processed more than once\", is the classic " +
      "signal to lengthen it or call <code>ChangeMessageVisibility</code>.</li>" +
      "<li><strong>Dead-letter queues</strong> — after <code>maxReceiveCount</code> failures a message " +
      "moves aside instead of blocking the queue forever. The answer to \"a poison message is stalling " +
      "processing\", and the place to look when messages disappear.</li>" +
      "<li><strong>Long polling</strong> — <code>ReceiveMessage</code> waits up to 20 seconds for a " +
      "message rather than returning empty immediately. Reduces both cost and latency, and is the answer " +
      "to \"we are paying for a huge number of empty receives\".</li>" +
      "<li><strong>Retention</strong> — 4 days by default, up to <strong>14 days</strong>.</li>" +
      "<li><strong>Delay queues</strong> hide new messages for up to 15 minutes; message timers do the " +
      "same per message.</li>" +
      "</ul>" +
      "<p>SQS is also the right thing to scale on. An Auto Scaling group tracking " +
      "<code>ApproximateNumberOfMessagesVisible</code> — or better, the backlog per instance — grows the " +
      "consumer fleet with the queue depth, which is the canonical loosely-coupled worker architecture.</p>",
    facts: [
      "Standard queues are <strong>at-least-once</strong> — design consumers to be idempotent.",
      "FIFO preserves order within a message group and deduplicates, at lower throughput.",
      "Visibility timeout: default 30 s, max 12 h. Too short causes duplicate processing.",
      "A dead-letter queue after <code>maxReceiveCount</code> retries stops a poison message blocking the queue.",
      "Long polling (up to 20 s) removes empty receives and cuts cost.",
      "Maximum retention is <strong>14 days</strong>; maximum message size is 256 KB (larger via the Extended Client and S3).",
      "Scale consumers on queue depth, not CPU."
    ],
    trap:
      "<p>SQS is <strong>pull</strong>: consumers poll, and a message is delivered to exactly one of them. " +
      "SNS is <strong>push</strong>: a message is delivered to every subscriber. If a question needs " +
      "several different systems to each react to the same event, one queue will not do it — that is " +
      "SNS fanning out to several queues, one per consumer.</p>",
    source: '<a href="https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html" target="_blank" rel="noopener">Amazon SQS</a>'
  },

  {
    id: "res-05",
    domain: "Design Resilient Architectures",
    title: "SNS, EventBridge and Kinesis: routing events",
    minutes: 5,
    body:
      "<p>Three messaging services that overlap enough to be confusing and are separated cleanly by what " +
      "the scenario emphasises.</p>" +
      "<p><strong>Amazon SNS</strong> is pub/sub fan-out. Publish once to a topic, every subscriber gets a " +
      "copy — Lambda functions, SQS queues, HTTP endpoints, email, SMS. Message filtering lets each " +
      "subscription take only the messages matching a filter policy. The pattern to recognise is " +
      "<strong>fan-out</strong>: SNS topic to several SQS queues, so each downstream system has its own " +
      "durable buffer and a slow consumer cannot affect the others.</p>" +
      "<p><strong>Amazon EventBridge</strong> is an event bus with content-based routing. Rules match on " +
      "the event's JSON structure and send it to targets. What makes it distinct:</p>" +
      "<ul>" +
      "<li>It receives events from <strong>AWS services themselves</strong> — an EC2 state change, an S3 " +
      "upload, an RDS event — so it is the answer to \"react when this AWS thing happens\".</li>" +
      "<li><strong>Scheduled rules</strong> replace cron. \"Run a Lambda every night at 2am\" is " +
      "EventBridge Scheduler.</li>" +
      "<li>It integrates with <strong>SaaS partners</strong> and supports a schema registry and an " +
      "archive/replay facility.</li>" +
      "</ul>" +
      "<p><strong>Amazon Kinesis Data Streams</strong> is an ordered, replayable log. Records stay for 24 " +
      "hours by default and up to 365 days, several independent consumers can read the same shard, and " +
      "order is preserved within a partition key. Reach for it when the scenario has <strong>streaming " +
      "data at volume with ordering or replay</strong>: clickstreams, IoT telemetry, log ingestion, " +
      "real-time analytics.</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Signal in the question</th><th>Service</th></tr>" +
      "<tr><td>One event, several unrelated systems must all get it</td><td><strong>SNS</strong></td></tr>" +
      "<tr><td>React to an AWS service event, or run on a schedule</td><td><strong>EventBridge</strong></td></tr>" +
      "<tr><td>Ordered, replayable, many consumers of the same stream</td><td><strong>Kinesis Data Streams</strong></td></tr>" +
      "<tr><td>Buffer work for one consumer fleet</td><td><strong>SQS</strong></td></tr>" +
      "<tr><td>Coordinate a multi-step workflow with retries and branching</td><td><strong>Step Functions</strong></td></tr>" +
      "<tr><td>Managed Kafka or RabbitMQ, because the app already speaks it</td><td><strong>MSK</strong> / <strong>Amazon MQ</strong></td></tr>" +
      "</table></div>" +
      "<p>Step Functions deserves its line: when a question describes a sequence of steps with error " +
      "handling, retries, waits and branches — and complains that the orchestration logic is scattered " +
      "through Lambda functions — the answer is a state machine.</p>",
    facts: [
      "SNS is <strong>push to many</strong>; SQS is <strong>pull by one</strong>. SNS → several SQS queues is the fan-out pattern.",
      "SNS message filtering delivers only matching messages to each subscription.",
      "EventBridge routes on event content and receives events from AWS services — the answer for \"react to an AWS event\".",
      "EventBridge Scheduler replaces cron for scheduled invocations.",
      "Kinesis Data Streams preserves order per partition key and retains data for replay (up to 365 days).",
      "Amazon MQ is the answer only when an existing app needs <strong>AMQP, MQTT or JMS</strong> without rewriting.",
      "Step Functions is for orchestration: retries, branching, waits and human approval steps."
    ],
    trap:
      "<p><strong>Kinesis Data Streams versus Data Firehose.</strong> Streams is a real-time log you write " +
      "consumers against, with shards to manage. Firehose is a fully managed <em>delivery</em> pipeline " +
      "that buffers and loads into S3, Redshift, OpenSearch or Splunk with no consumer code and near " +
      "real-time (buffered, typically 60 s) latency. \"Least operational overhead to land streaming data " +
      "in S3\" is always Firehose.</p>",
    source: '<a href="https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-what-is.html" target="_blank" rel="noopener">Amazon EventBridge</a>'
  },

  {
    id: "res-06",
    domain: "Design Resilient Architectures",
    title: "Durable storage: S3, EBS and EFS",
    minutes: 5,
    body:
      "<p>Three storage services with different failure domains, and the exam picks between them on " +
      "access pattern rather than on size.</p>" +
      "<p><strong>Amazon S3</strong> is object storage: eleven nines of durability, replicated across at " +
      "least three AZs automatically, unlimited capacity, reached over HTTPS. It is not a filesystem — no " +
      "partial writes, no POSIX semantics — so anything expecting to mount a drive and seek within a file " +
      "is not an S3 workload. Resilience features worth naming:</p>" +
      "<ul>" +
      "<li><strong>Versioning</strong> — every overwrite and delete keeps the old version, which is the " +
      "protection against accidental deletion and ransomware.</li>" +
      "<li><strong>Replication</strong> — Cross-Region (CRR) for DR and latency, Same-Region (SRR) for log " +
      "aggregation and compliance. Both require versioning on both buckets, and both are " +
      "<em>asynchronous</em> and apply only to <em>new</em> objects unless you run Batch Replication.</li>" +
      "<li><strong>S3 Replication Time Control</strong> gives a 15-minute replication SLA, for when the " +
      "question puts a number on it.</li>" +
      "</ul>" +
      "<p><strong>Amazon EBS</strong> is a block volume attached to one instance, living in <strong>one " +
      "AZ</strong>. That single-AZ scope is its defining limitation: if the AZ fails, the volume is gone " +
      "with it. Durability comes from <strong>snapshots</strong>, which are incremental and stored in S3 " +
      "across AZs; a snapshot can be copied to another Region for DR, and Data Lifecycle Manager " +
      "automates the schedule. Restoring a snapshot into another AZ is how you move a volume. Note that " +
      "<em>io2 Block Express</em> and <em>Multi-Attach</em> allow one volume to attach to several " +
      "instances, but only cluster-aware applications should use it.</p>" +
      "<p><strong>Amazon EFS</strong> is an NFS filesystem that many instances mount at once, across " +
      "multiple AZs, growing and shrinking automatically. It is the answer whenever a question describes " +
      "<strong>shared files across a fleet</strong> — a content management system, a shared upload " +
      "directory, a build cache. Regional (multi-AZ) storage classes are the resilient choice; One Zone " +
      "is cheaper and single-AZ.</p>" +
      "<p>The one-line rule the exam rewards: <strong>one instance, block device ⇒ EBS. Many instances, " +
      "shared filesystem ⇒ EFS. Objects over HTTP, any scale ⇒ S3.</strong> And instance store is " +
      "ephemeral — data is lost on stop or terminate, so it never answers a durability question.</p>",
    facts: [
      "S3 gives 11 nines of durability across ≥3 AZs; EBS is a <strong>single-AZ</strong> volume.",
      "EBS durability comes from <strong>incremental snapshots</strong> stored in S3; copy them cross-Region for DR.",
      "S3 replication requires <strong>versioning on both buckets</strong>, is asynchronous and covers new objects only.",
      "S3 Replication Time Control provides a 15-minute replication SLA.",
      "EFS is multi-AZ shared NFS; EFS One Zone is cheaper and single-AZ.",
      "Instance store is ephemeral — lost on stop or terminate.",
      "MFA Delete plus versioning is the strongest guard against accidental or malicious object deletion."
    ],
    trap:
      "<p><strong>EFS versus FSx.</strong> EFS is NFS, and therefore Linux. If the workload is " +
      "<strong>Windows</strong> and needs SMB and Active Directory integration, the answer is " +
      "<strong>FSx for Windows File Server</strong>. If it is high-performance computing needing hundreds " +
      "of GB/s, it is <strong>FSx for Lustre</strong>. A question mentioning Windows file shares with EFS " +
      "as an option is testing exactly this.</p>",
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/DataDurability.html" target="_blank" rel="noopener">S3 data protection and durability</a>'
  },

  {
    id: "res-07",
    domain: "Design Resilient Architectures",
    title: "Database resilience: Multi-AZ, replicas and global tables",
    minutes: 6,
    body:
      "<p>The most reliably tested comparison in the whole domain is <strong>RDS Multi-AZ versus read " +
      "replicas</strong>, because they sound related and solve different problems.</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th></th><th>Multi-AZ</th><th>Read replica</th></tr>" +
      "<tr><td>Purpose</td><td><strong>Availability</strong></td><td><strong>Read scaling</strong></td></tr>" +
      "<tr><td>Replication</td><td>Synchronous</td><td>Asynchronous</td></tr>" +
      "<tr><td>Readable?</td><td>No — the standby serves nothing (in the classic one-standby deployment)</td><td>Yes</td></tr>" +
      "<tr><td>Failover</td><td>Automatic, DNS switches, 60–120 s</td><td>Manual promotion</td></tr>" +
      "<tr><td>Scope</td><td>Another AZ</td><td>Same or <strong>another Region</strong></td></tr>" +
      "</table></div>" +
      "<p>So: \"the database must survive an AZ failure with no administrative action\" is Multi-AZ. \"Reports " +
      "are slowing down the production database\" is a read replica. \"Both\" is a legitimate answer and " +
      "often the correct one. The newer <strong>Multi-AZ DB cluster</strong> deployment blurs the line — " +
      "two <em>readable</em> standbys and faster failover — and is the answer when a question wants both " +
      "at once with lower failover time.</p>" +
      "<p><strong>Amazon Aurora</strong> changes the shape. Storage is a shared, distributed volume " +
      "keeping <strong>six copies across three AZs</strong>, self-healing, and separate from compute. " +
      "Consequences the exam asks about: replicas are fast to add and can be promoted in about 30 " +
      "seconds, up to 15 of them; the reader endpoint load-balances across them; failover is much faster " +
      "than RDS; <strong>Aurora Global Database</strong> replicates to secondary Regions with typical " +
      "lag under a second and cross-Region failover in about a minute — the standard answer for a " +
      "relational database with a tight cross-Region RTO.</p>" +
      "<p><strong>DynamoDB</strong> is multi-AZ by default with nothing to configure. Its resilience " +
      "features: <strong>global tables</strong> for active-active multi-Region replication, " +
      "<strong>point-in-time recovery</strong> to any second in the last 35 days, and on-demand backups " +
      "that live independently of the table.</p>" +
      "<p>Backups, briefly, because they are asked precisely. RDS automated backups run daily with " +
      "transaction logs and give point-in-time recovery, retained 1–35 days and <strong>deleted with the " +
      "instance</strong>. Manual snapshots persist until you delete them. <strong>AWS Backup</strong> is " +
      "the answer whenever a question wants one policy across many services and accounts, with a vault " +
      "lock for immutability.</p>",
    facts: [
      "<strong>Multi-AZ = availability, synchronous, not readable. Read replica = scale, asynchronous, readable.</strong>",
      "Read replicas can be cross-Region and are promoted manually; Multi-AZ fails over automatically.",
      "Aurora keeps <strong>six copies across three AZs</strong> and supports up to 15 replicas.",
      "Aurora Global Database: sub-second cross-Region lag, roughly one-minute failover.",
      "DynamoDB global tables give active-active multi-Region writes.",
      "DynamoDB PITR restores to any second in the last <strong>35 days</strong>.",
      "RDS automated backups are deleted with the instance; manual snapshots are not."
    ],
    trap:
      "<p>A read replica is <strong>not a backup</strong>. It replicates deletions and corruption within " +
      "seconds, so it protects against a failed instance, not against a bad migration or a dropped table. " +
      "Any question about recovering from human error wants point-in-time recovery or a snapshot, not a " +
      "replica.</p>",
    source: '<a href="https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html" target="_blank" rel="noopener">RDS Multi-AZ deployments</a>'
  },

  {
    id: "res-08",
    domain: "Design Resilient Architectures",
    title: "Route 53 and failing over",
    minutes: 4,
    body:
      "<p>Route 53 is DNS, but on this exam it is mostly a <strong>failover and traffic-steering</strong> " +
      "mechanism. The routing policies each answer a different question and are asked by name:</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Policy</th><th>Use when</th></tr>" +
      "<tr><td><strong>Simple</strong></td><td>One record, no logic</td></tr>" +
      "<tr><td><strong>Weighted</strong></td><td>Splitting traffic by percentage — canary releases, blue/green, A/B tests</td></tr>" +
      "<tr><td><strong>Latency</strong></td><td>Send each user to the Region that is <em>fastest for them</em></td></tr>" +
      "<tr><td><strong>Failover</strong></td><td>Primary and secondary, switched by a health check — active/passive DR</td></tr>" +
      "<tr><td><strong>Geolocation</strong></td><td>Route by where the user <em>is</em> — compliance, licensing, language</td></tr>" +
      "<tr><td><strong>Geoproximity</strong></td><td>Route by distance, with a bias to shift the boundary</td></tr>" +
      "<tr><td><strong>Multivalue answer</strong></td><td>Several healthy IPs returned at once — cheap client-side spreading, not a load balancer</td></tr>" +
      "</table></div>" +
      "<p><strong>Latency versus geolocation</strong> is the pairing that decides questions. Latency is " +
      "about <em>performance</em>; geolocation is about <em>rules</em>. \"European users' data must stay " +
      "in Europe\" is geolocation even though latency routing would usually send them there anyway.</p>" +
      "<p><strong>Health checks</strong> are what make failover work: Route 53 checks an endpoint, another " +
      "health check, or a CloudWatch alarm, and stops returning records that fail. Calculated health " +
      "checks combine several children, which is how you express \"the site is healthy if at least two of " +
      "these three are\".</p>" +
      "<p>Two record facts that carry their own questions. An <strong>alias record</strong> points at an " +
      "AWS resource — an ALB, CloudFront, S3 website endpoint, API Gateway — is free to query, and " +
      "<strong>can exist at the zone apex</strong> (<code>example.com</code>), where a CNAME cannot. That " +
      "makes \"point the root domain at a load balancer\" an alias record every time. And DNS " +
      "<strong>TTL</strong> caps how fast a failover actually takes effect, so a DR design with a " +
      "one-hour TTL cannot have a five-minute RTO.</p>",
    facts: [
      "<strong>Alias records work at the zone apex and are free to query</strong>; CNAMEs cannot be used at the apex.",
      "Failover routing plus a health check is the active/passive DR pattern.",
      "<strong>Latency = performance. Geolocation = rules and compliance.</strong>",
      "Weighted routing is how you canary or blue/green across environments.",
      "Calculated health checks combine child checks with a threshold.",
      "TTL bounds real failover time — lower it before a planned cutover.",
      "Route 53 is a global service; its hosted zones are not regional."
    ],
    trap:
      "<p>DNS failover is not instant and not client-proof: resolvers and browsers cache beyond TTL. When " +
      "a question demands failover in seconds rather than minutes, the answer is usually <strong>AWS " +
      "Global Accelerator</strong>, whose anycast IPs never change and which reroutes at the network " +
      "layer, not <strong>Route 53</strong>.</p>",
    source: '<a href="https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy.html" target="_blank" rel="noopener">Route 53 routing policies</a>'
  },

  /* ══════════════════  Design High-Performing Architectures  ══════════════════ */

  {
    id: "perf-01",
    domain: "Design High-Performing Architectures",
    title: "Choosing compute",
    minutes: 5,
    body:
      "<p>Compute questions are decided by two things: how long the work runs, and how much of the " +
      "machine you want to be responsible for.</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Option</th><th>Choose when</th></tr>" +
      "<tr><td><strong>Lambda</strong></td><td>Event-driven, bursty or idle much of the time, and each unit of work finishes within <strong>15 minutes</strong></td></tr>" +
      "<tr><td><strong>Fargate</strong></td><td>Containers, no instances to manage, no long-running host to patch</td></tr>" +
      "<tr><td><strong>ECS on EC2</strong></td><td>Containers where you need control of the host, GPUs, or already-purchased capacity</td></tr>" +
      "<tr><td><strong>EKS</strong></td><td>The question says Kubernetes, or portability across clouds</td></tr>" +
      "<tr><td><strong>EC2</strong></td><td>Full OS control, licensed software, or steady long-running load</td></tr>" +
      "<tr><td><strong>Batch</strong></td><td>Queued batch jobs that should provision and tear down their own compute</td></tr>" +
      "</table></div>" +
      "<p>The <strong>15-minute Lambda ceiling</strong> is the single most useful elimination on the exam. " +
      "Any scenario describing a job that runs for hours rules Lambda out immediately, regardless of how " +
      "attractive \"serverless\" sounds. The other Lambda constraints worth carrying: memory from 128 MB " +
      "to 10 GB (CPU scales with it), a 512 MB to 10 GB writable <code>/tmp</code>, a 6 MB synchronous " +
      "payload, and 1,000 concurrent executions per Region by default.</p>" +
      "<p><strong>Cold starts</strong> come up as a symptom: \"the first request after a quiet period is " +
      "slow\". The answer is <strong>provisioned concurrency</strong>, which keeps initialised " +
      "environments warm. If the question instead complains that a Lambda is overwhelming a downstream " +
      "database, the answer is <strong>reserved concurrency</strong>, which caps how many can run at once. " +
      "Two similar names, opposite jobs.</p>" +
      "<p>EC2 instance families are worth recognising by letter, because questions describe a workload and " +
      "expect you to name the family:</p>" +
      "<ul>" +
      "<li><strong>T</strong> — burstable, cheap, credit-based. Good for spiky low-average load; the trap " +
      "is sustained load exhausting credits.</li>" +
      "<li><strong>M</strong> — general purpose, balanced.</li>" +
      "<li><strong>C</strong> — compute optimised: batch processing, media transcoding, gaming servers, " +
      "scientific modelling.</li>" +
      "<li><strong>R</strong>, <strong>X</strong>, <strong>z</strong> — memory optimised: in-memory " +
      "databases, large caches, SAP HANA.</li>" +
      "<li><strong>I</strong>, <strong>D</strong>, <strong>H</strong> — storage optimised, with local NVMe " +
      "for very high random IOPS: NoSQL databases, data warehouses.</li>" +
      "<li><strong>P</strong>, <strong>G</strong>, <strong>Inf</strong>, <strong>Trn</strong> — accelerated: " +
      "machine learning training and inference, graphics.</li>" +
      "</ul>" +
      "<p><strong>Graviton</strong> instances (the <code>g</code> suffix, as in <code>m7g</code>) run ARM " +
      "and offer materially better price-performance — the answer when a question wants more performance " +
      "per dollar and the workload can be recompiled.</p>",
    facts: [
      "<strong>Lambda's hard limit is 15 minutes.</strong> Anything longer is Fargate, ECS, EC2 or Batch.",
      "Lambda memory 128 MB – 10 GB, and CPU scales with memory — so more memory can be <em>cheaper</em> for CPU-bound work.",
      "<strong>Provisioned</strong> concurrency removes cold starts; <strong>reserved</strong> concurrency caps blast radius on a downstream system.",
      "Fargate is the answer to \"containers with no servers to manage\".",
      "C family = compute; R/X = memory; I/D = local storage IOPS; P/G = GPU.",
      "T-family instances are burstable and can run out of CPU credits under sustained load.",
      "Graviton (ARM) gives better price-performance for workloads that can be recompiled."
    ],
    trap:
      "<p><strong>ECS versus EKS</strong> is decided by the words in the question, not by merit. If it says " +
      "Kubernetes, existing Helm charts, or portability to another cloud, it is EKS. If it says \"least " +
      "operational overhead\" and nothing about Kubernetes, it is ECS on Fargate. Both run containers; " +
      "the exam is testing which vocabulary you matched.</p>",
    source: '<a href="https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html" target="_blank" rel="noopener">Lambda quotas</a>'
  },

  {
    id: "perf-02",
    domain: "Design High-Performing Architectures",
    title: "Block storage performance",
    minutes: 5,
    body:
      "<p>EBS volume types are asked about in a very specific way: a question gives an IOPS or throughput " +
      "number, or a workload name, and expects the right type.</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Type</th><th>Shape</th><th>Ceiling</th><th>Use for</th></tr>" +
      "<tr><td><strong>gp3</strong></td><td>General SSD, IOPS and throughput set <em>independently</em> of size</td><td>16,000 IOPS, 1,000 MB/s</td><td>The sensible default for most workloads</td></tr>" +
      "<tr><td><strong>gp2</strong></td><td>General SSD, 3 IOPS per GB, burst to 3,000</td><td>16,000 IOPS</td><td>Legacy — gp3 is cheaper and faster</td></tr>" +
      "<tr><td><strong>io2 Block Express</strong></td><td>Provisioned IOPS SSD, highest durability</td><td>256,000 IOPS, sub-ms latency</td><td>Critical databases; Multi-Attach</td></tr>" +
      "<tr><td><strong>st1</strong></td><td>Throughput HDD</td><td>500 MB/s</td><td>Big sequential reads: log processing, data warehouses</td></tr>" +
      "<tr><td><strong>sc1</strong></td><td>Cold HDD</td><td>250 MB/s</td><td>Infrequently accessed bulk, lowest cost</td></tr>" +
      "</table></div>" +
      "<p>Two rules that resolve most questions. <strong>HDD volumes cannot be boot volumes</strong>, so " +
      "any option offering st1 or sc1 for a root device is wrong. And <strong>gp3 decouples performance " +
      "from capacity</strong> — under gp2 the only way to get more IOPS was to buy a bigger volume, so a " +
      "scenario describing exactly that over-provisioning is asking you to migrate to gp3.</p>" +
      "<p>Above about 64,000 IOPS you also need a <strong>Nitro-based instance</strong>, and the instance " +
      "type itself carries an EBS bandwidth ceiling — a small instance cannot use a large volume's " +
      "provisioned IOPS. When a question says the volume is provisioned for 60,000 IOPS but the " +
      "application sees far less, the bottleneck is the instance, and the fix is <strong>EBS " +
      "optimisation on a larger instance type</strong>.</p>" +
      "<p><strong>Instance store</strong> is the local NVMe attached physically to the host. It is the " +
      "fastest storage available — millions of IOPS on I-family instances — and it is <strong>ephemeral</strong>: " +
      "stopping or terminating the instance destroys it, and a hardware failure takes it with the host. " +
      "So it is the right answer for a scratch space, a cache, a buffer or a replicated distributed " +
      "database's local shard, and the wrong answer for anything that must survive.</p>" +
      "<p>Modern EBS volumes can also be changed live — <strong>elastic volumes</strong> let you grow size " +
      "and change type without detaching, though the filesystem still needs extending inside the OS.</p>",
    facts: [
      "<strong>gp3</strong> sets IOPS and throughput independently of size — the default choice, and cheaper than gp2.",
      "<strong>io2 Block Express</strong> reaches 256,000 IOPS and supports Multi-Attach across instances.",
      "<strong>st1 and sc1 are HDD and cannot be boot volumes.</strong>",
      "st1 is for large sequential throughput; random small reads on HDD perform terribly.",
      "Instance store is the fastest and is <strong>lost on stop or terminate</strong>.",
      "The instance type caps EBS bandwidth — provisioned IOPS you cannot reach means the instance is too small.",
      "Elastic Volumes change size and type in place with no downtime."
    ],
    trap:
      "<p>\"High IOPS\" alone does not mean io2. gp3 provisions up to 16,000 IOPS at a fraction of the cost, " +
      "so io2 is only correct when the question needs <em>more than that</em>, sub-millisecond latency, " +
      "the higher durability figure, or Multi-Attach. Reaching for the most expensive volume by reflex " +
      "loses cost-optimisation marks in the other direction.</p>",
    source: '<a href="https://docs.aws.amazon.com/ebs/latest/userguide/ebs-volume-types.html" target="_blank" rel="noopener">EBS volume types</a>'
  },

  {
    id: "perf-03",
    domain: "Design High-Performing Architectures",
    title: "Shared filesystems and object performance",
    minutes: 5,
    body:
      "<p>Beyond EFS there is the <strong>FSx family</strong>, and each member exists to answer one " +
      "sentence in a question:</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Service</th><th>The words that select it</th></tr>" +
      "<tr><td><strong>EFS</strong></td><td>Linux, NFS, shared across many instances, elastic</td></tr>" +
      "<tr><td><strong>FSx for Windows File Server</strong></td><td><strong>Windows</strong>, SMB, Active Directory, DFS</td></tr>" +
      "<tr><td><strong>FSx for Lustre</strong></td><td>HPC, machine learning, hundreds of GB/s, and it can <strong>link to an S3 bucket</strong></td></tr>" +
      "<tr><td><strong>FSx for NetApp ONTAP</strong></td><td>Existing NetApp estate, multi-protocol (NFS <em>and</em> SMB and iSCSI), snapshots and cloning</td></tr>" +
      "<tr><td><strong>FSx for OpenZFS</strong></td><td>Migrating a ZFS filesystem, low-latency NFS</td></tr>" +
      "</table></div>" +
      "<p>FSx for Lustre's S3 integration is asked about specifically: it presents objects in a bucket as " +
      "files, processes them at HPC speed, and writes results back — the answer for a compute cluster " +
      "chewing through a data lake.</p>" +
      "<p><strong>EFS performance modes</strong> matter because the wrong one is a real bottleneck. Use " +
      "<strong>Elastic throughput</strong> unless the question describes steady, predictable load, in " +
      "which case <em>Provisioned</em> is cheaper. <em>Bursting</em> throughput scales with stored data, " +
      "which is why a small EFS filesystem with heavy traffic throttles — the classic \"our EFS got slow\" " +
      "scenario. Storage classes also matter: Standard, plus <strong>Infrequent Access</strong> and " +
      "<strong>Archive</strong> tiers driven by lifecycle policy.</p>" +
      "<p><strong>S3 performance</strong> is largely automatic now: at least 3,500 <code>PUT</code> and " +
      "5,500 <code>GET</code> requests per second <em>per prefix</em>, and prefixes scale horizontally, " +
      "so spreading keys across prefixes multiplies throughput. Two features carry questions of their own. " +
      "<strong>Multipart upload</strong> is required above 5 GB and recommended above 100 MB, uploading " +
      "parts in parallel and retrying only failed parts. <strong>S3 Transfer Acceleration</strong> routes " +
      "uploads through the nearest CloudFront edge onto the AWS backbone — the answer for users on the " +
      "other side of the world uploading large files.</p>" +
      "<p><strong>S3 Express One Zone</strong> is the single-digit-millisecond storage class for " +
      "request-heavy workloads in one AZ, and <strong>Mountpoint for S3</strong> lets read-heavy " +
      "applications treat a bucket as a filesystem — useful to recognise, but never the answer to a " +
      "durability or general-purpose file-sharing question.</p>",
    facts: [
      "<strong>Windows and SMB ⇒ FSx for Windows File Server.</strong> Linux and NFS ⇒ EFS.",
      "<strong>HPC or ML at hundreds of GB/s ⇒ FSx for Lustre</strong>, which can link directly to an S3 bucket.",
      "EFS <em>Bursting</em> throughput scales with stored data — a small, busy filesystem throttles.",
      "S3 supports 3,500 PUT and 5,500 GET per second <strong>per prefix</strong>, and prefixes scale out.",
      "Multipart upload is mandatory above 5 GB and improves resilience and speed above ~100 MB.",
      "<strong>Transfer Acceleration</strong> speeds long-distance uploads via CloudFront edges.",
      "An S3 object can be up to 5 TB; a single PUT is capped at 5 GB."
    ],
    trap:
      "<p><strong>Transfer Acceleration versus CloudFront.</strong> CloudFront caches content for " +
      "<em>downloads</em>. Transfer Acceleration speeds <em>uploads</em> into a bucket and caches " +
      "nothing. And where the transfer is measured in terabytes over a slow link, neither is the answer — " +
      "that is <strong>AWS Snowball</strong>, or <strong>DataSync</strong> over a decent connection.</p>",
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/optimizing-performance.html" target="_blank" rel="noopener">S3 performance guidelines</a>'
  },

  {
    id: "perf-04",
    domain: "Design High-Performing Architectures",
    title: "Caching, at every layer",
    minutes: 5,
    body:
      "<p>\"It is too slow\" almost always has a caching answer, and the exam wants the right layer.</p>" +
      "<p><strong>CloudFront</strong> caches at the edge, in over 400 points of presence. It fronts S3, an " +
      "ALB, an EC2 instance or any HTTP origin, and it does three things at once: cuts latency for distant " +
      "users, absorbs load from the origin, and reduces data-transfer cost, since edge-to-user transfer is " +
      "cheaper than origin-to-user. Cache behaviour is controlled per path pattern, so " +
      "<code>/static/*</code> can cache for a day while <code>/api/*</code> does not cache at all. " +
      "<strong>Cache invalidation</strong> exists but is the wrong habit — versioned object names are the " +
      "recommended pattern. Signed URLs and signed cookies restrict who can fetch, and Lambda@Edge or " +
      "CloudFront Functions run code at the edge for header manipulation, redirects and A/B tests.</p>" +
      "<p><strong>ElastiCache</strong> caches in front of a database, and the choice between engines is a " +
      "standing exam question:</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th></th><th>Redis / Valkey</th><th>Memcached</th></tr>" +
      "<tr><td>Data structures</td><td>Lists, sets, sorted sets, streams</td><td>Strings only</td></tr>" +
      "<tr><td>Persistence and replication</td><td><strong>Yes</strong>, with Multi-AZ failover</td><td>No</td></tr>" +
      "<tr><td>Scaling</td><td>Cluster mode shards</td><td>Simple horizontal, multi-threaded</td></tr>" +
      "<tr><td>Choose for</td><td>Leaderboards, session stores, pub/sub, anything needing durability</td><td>A pure, simple, cheap cache</td></tr>" +
      "</table></div>" +
      "<p>The rule: <strong>if the question mentions persistence, replication, failover, or anything more " +
      "structured than a key and a string, it is Redis.</strong> If it stresses simplicity and " +
      "multi-threaded scale-out for a plain object cache, Memcached. <strong>MemoryDB</strong> is the " +
      "third option — a durable, Multi-AZ Redis-compatible <em>database</em>, for when the in-memory store " +
      "is the system of record rather than a cache.</p>" +
      "<p><strong>DynamoDB Accelerator (DAX)</strong> is a purpose-built, in-front-of-DynamoDB cache " +
      "delivering microsecond reads with no application changes beyond swapping the client. If a question " +
      "says a DynamoDB table is read-heavy and needs microseconds, the answer is DAX, not ElastiCache.</p>" +
      "<p><strong>AWS Global Accelerator</strong> is not a cache at all: it puts users onto the AWS " +
      "backbone at the nearest edge and routes to the closest healthy endpoint. Use it for non-HTTP " +
      "protocols, gaming, VoIP, or fast multi-Region failover behind two static anycast IPs.</p>",
    facts: [
      "CloudFront caches at the edge and reduces latency, origin load <em>and</em> data transfer cost.",
      "Cache behaviours are per path pattern; prefer versioned filenames over invalidations.",
      "<strong>Redis for persistence, replication, failover or rich data types. Memcached for a simple cache.</strong>",
      "<strong>DAX</strong> is the microsecond cache for DynamoDB specifically.",
      "MemoryDB is a durable Redis-compatible primary database, not a cache.",
      "Global Accelerator accelerates TCP/UDP over the AWS backbone and does not cache.",
      "Signed URLs and signed cookies restrict access to private CloudFront content."
    ],
    trap:
      "<p><strong>Lazy loading versus write-through</strong> shows up in cache-strategy questions. Lazy " +
      "loading only caches what is asked for, so the cache stays small but every miss is slow and data can " +
      "go stale. Write-through updates the cache on every write, so reads are always fresh but the cache " +
      "fills with data nobody reads. A TTL on top of either is the usual compromise, and \"stale data is " +
      "being served\" is a TTL question.</p>",
    source: '<a href="https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/SelectEngine.html" target="_blank" rel="noopener">Comparing ElastiCache engines</a>'
  },

  {
    id: "perf-05",
    domain: "Design High-Performing Architectures",
    title: "Choosing a database",
    minutes: 5,
    body:
      "<p>AWS's position is that there is a purpose-built database for each access pattern, and the exam " +
      "tests whether you can hear the pattern in the scenario.</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Pattern in the question</th><th>Service</th></tr>" +
      "<tr><td>Existing MySQL/PostgreSQL/Oracle/SQL Server, joins, transactions</td><td><strong>Amazon RDS</strong></td></tr>" +
      "<tr><td>The same, but cloud-native performance and fast failover</td><td><strong>Aurora</strong></td></tr>" +
      "<tr><td>Key-value or document at any scale, single-digit-millisecond, serverless</td><td><strong>DynamoDB</strong></td></tr>" +
      "<tr><td>MongoDB workload or API</td><td><strong>DocumentDB</strong></td></tr>" +
      "<tr><td>Relationships, social graph, fraud rings, recommendations</td><td><strong>Neptune</strong></td></tr>" +
      "<tr><td>Time-series: IoT sensors, metrics</td><td><strong>Timestream</strong></td></tr>" +
      "<tr><td>Cassandra workload</td><td><strong>Keyspaces</strong></td></tr>" +
      "<tr><td>Petabyte analytics and BI over structured data</td><td><strong>Redshift</strong></td></tr>" +
      "<tr><td>Full-text search, log analytics, dashboards</td><td><strong>OpenSearch Service</strong></td></tr>" +
      "<tr><td>Ledger with a verifiable, immutable history</td><td><strong>QLDB</strong></td></tr>" +
      "</table></div>" +
      "<p>The comparison worth internalising is <strong>RDS versus DynamoDB</strong>, because it decides " +
      "more questions than anything else in the domain. Choose RDS when the scenario mentions " +
      "<em>complex queries, joins, reporting SQL, transactions across tables, or an existing relational " +
      "schema</em>. Choose DynamoDB when it mentions <em>massive or unpredictable scale, key-based " +
      "lookups, consistent single-digit-millisecond latency, a flexible schema, or no servers to " +
      "manage</em>. \"Millions of requests per second\" is DynamoDB; \"our accountants need to run ad-hoc " +
      "SQL\" is not.</p>" +
      "<p><strong>Aurora versus RDS</strong>: Aurora is MySQL- and PostgreSQL-compatible, up to five times " +
      "faster than MySQL on RDS, stores six copies across three AZs, scales storage automatically to 128 " +
      "TiB, and fails over far faster. It is the answer when a relational database needs more performance " +
      "or availability than RDS gives without changing the application. <strong>Aurora Serverless " +
      "v2</strong> scales capacity in fine increments and is the answer for variable or intermittent " +
      "relational load.</p>" +
      "<p><strong>Redshift versus Athena</strong> is the other recurring pair. Redshift is a provisioned " +
      "(or serverless) data warehouse for repeated, complex analytical queries at scale. Athena queries " +
      "data <em>where it already sits in S3</em>, with no infrastructure and per-query pricing — the " +
      "answer for occasional or ad-hoc analysis, especially of logs.</p>",
    facts: [
      "Joins, transactions and ad-hoc SQL ⇒ relational. Key-value at massive scale ⇒ DynamoDB.",
      "Aurora: 6 copies across 3 AZs, storage auto-scaling to 128 TiB, up to 15 replicas, fast failover.",
      "Graph relationships ⇒ <strong>Neptune</strong>; time-series ⇒ <strong>Timestream</strong>; MongoDB API ⇒ <strong>DocumentDB</strong>.",
      "<strong>Athena</strong> for ad-hoc SQL over S3 with no infrastructure; <strong>Redshift</strong> for a real warehouse.",
      "OpenSearch is the answer for full-text search and log analytics dashboards.",
      "RDS supports MySQL, PostgreSQL, MariaDB, Oracle, SQL Server and IBM Db2 — but you still manage schema and tuning.",
      "Aurora Serverless v2 fits variable or intermittent relational workloads."
    ],
    trap:
      "<p>\"Managed\" is not the same as \"serverless\". RDS is managed but you still pick an instance size " +
      "and pay for it while idle. If the question stresses <em>no capacity planning at all</em> alongside " +
      "unpredictable traffic, it is pointing at DynamoDB on-demand or Aurora Serverless — not at a " +
      "right-sized RDS instance.</p>",
    source: '<a href="https://docs.aws.amazon.com/whitepapers/latest/aws-overview/database.html" target="_blank" rel="noopener">AWS database services overview</a>'
  },

  {
    id: "perf-06",
    domain: "Design High-Performing Architectures",
    title: "Making DynamoDB fast",
    minutes: 5,
    body:
      "<p>DynamoDB scales indefinitely provided the data model cooperates, and most DynamoDB questions are " +
      "really about the data model.</p>" +
      "<p>A table's primary key is either a <strong>partition key</strong> alone or a partition key plus a " +
      "<strong>sort key</strong>. The partition key decides which physical partition the item lands on, so " +
      "a key with few distinct values — a status field, a country, today's date — concentrates traffic on " +
      "one partition and creates a <strong>hot partition</strong>. That is the diagnosis behind every " +
      "\"throttled despite plenty of provisioned capacity\" scenario, and the fix is a " +
      "<strong>high-cardinality partition key</strong>, or write sharding by appending a suffix.</p>" +
      "<p>Secondary indexes let you query by something other than the primary key:</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th></th><th>Global secondary index</th><th>Local secondary index</th></tr>" +
      "<tr><td>Partition key</td><td><strong>Different</strong> from the table's</td><td>Same as the table's</td></tr>" +
      "<tr><td>Created</td><td>Any time</td><td><strong>Only at table creation</strong></td></tr>" +
      "<tr><td>Consistency</td><td>Eventual only</td><td>Strong available</td></tr>" +
      "<tr><td>Capacity</td><td>Its own</td><td>Shares the table's</td></tr>" +
      "</table></div>" +
      "<p>\"We need to query on an attribute we did not plan for, on an existing table\" therefore has " +
      "exactly one answer: a GSI, because an LSI cannot be added later.</p>" +
      "<p><strong>Capacity modes</strong>: <em>provisioned</em> is cheaper for steady, predictable traffic " +
      "and can auto-scale; <em>on-demand</em> handles spikes with no planning and is the answer for " +
      "unpredictable or brand-new workloads. Reads come in two flavours — eventually consistent (the " +
      "default, and half the cost) and strongly consistent — and a question insisting a read must reflect " +
      "the write that just happened is asking for strong consistency, which costs twice as much and " +
      "cannot be served from a GSI.</p>" +
      "<p>Three more features carry their own questions. <strong>DAX</strong> gives microsecond reads. " +
      "<strong>DynamoDB Streams</strong> emit an ordered record of every change, which is how you trigger " +
      "a Lambda on modification — the standard event-driven pattern. <strong>TTL</strong> deletes expired " +
      "items automatically at no cost, the answer for session data and anything with a natural expiry.</p>",
    facts: [
      "Throttling with capacity to spare means a <strong>hot partition</strong> — the partition key lacks cardinality.",
      "<strong>An LSI can only be created with the table; a GSI can be added at any time.</strong>",
      "GSIs are eventually consistent and have their own capacity; LSIs share the table's and allow strong reads.",
      "On-demand for unpredictable traffic, provisioned (with auto scaling) for steady traffic.",
      "Strongly consistent reads cost twice as much and cannot be served by a GSI.",
      "<strong>DynamoDB Streams</strong> plus Lambda is the change-data-capture pattern.",
      "<strong>TTL</strong> expires items automatically and free of charge.",
      "An item is capped at 400 KB — store large payloads in S3 and keep the pointer in the item."
    ],
    trap:
      "<p><strong>Scan versus Query.</strong> A <code>Scan</code> reads the whole table and is almost always " +
      "the wrong answer in an exam scenario about performance or cost. A <code>Query</code> uses the " +
      "partition key and reads only what it needs. If an application is scanning, the fix is a better key " +
      "design or an index, not more capacity.</p>",
    source: '<a href="https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/best-practices.html" target="_blank" rel="noopener">DynamoDB best practices</a>'
  },

  {
    id: "perf-07",
    domain: "Design High-Performing Architectures",
    title: "Network performance and hybrid connectivity",
    minutes: 5,
    body:
      "<p>Two halves: making the network inside AWS fast, and connecting to what is outside it.</p>" +
      "<p><strong>Placement groups</strong> control where instances physically sit:</p>" +
      "<ul>" +
      "<li><strong>Cluster</strong> — packed into one rack in one AZ. Lowest latency and highest throughput " +
      "(up to 100 Gbps between instances), and the answer for tightly coupled HPC. The trade-off is that a " +
      "rack failure takes everything with it.</li>" +
      "<li><strong>Spread</strong> — each instance on distinct hardware, up to seven per AZ. For a small " +
      "number of critical instances that must not fail together.</li>" +
      "<li><strong>Partition</strong> — groups of instances on separate racks, up to seven partitions per " +
      "AZ. For large distributed systems that already understand replicas: HDFS, Cassandra, Kafka.</li>" +
      "</ul>" +
      "<p>Alongside them: <strong>Enhanced Networking (ENA)</strong> for higher packet-per-second " +
      "throughput and lower jitter, and <strong>EFA</strong> — an Elastic Fabric Adapter — for MPI and " +
      "NCCL workloads that need OS-bypass. If a question names MPI or tightly coupled HPC, it wants a " +
      "cluster placement group with EFA.</p>" +
      "<p>For hybrid connectivity the choice is between two options and often both:</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th></th><th>Site-to-Site VPN</th><th>Direct Connect</th></tr>" +
      "<tr><td>Path</td><td>Over the public internet, encrypted</td><td><strong>A dedicated private circuit</strong></td></tr>" +
      "<tr><td>Set-up</td><td>Minutes</td><td><strong>Weeks to months</strong></td></tr>" +
      "<tr><td>Bandwidth</td><td>Up to ~1.25 Gbps per tunnel</td><td>1, 10 or 100 Gbps</td></tr>" +
      "<tr><td>Latency</td><td>Variable</td><td><strong>Consistent</strong></td></tr>" +
      "<tr><td>Encryption</td><td>Built in (IPsec)</td><td><strong>Not encrypted by default</strong> — add a VPN over it or use MACsec</td></tr>" +
      "</table></div>" +
      "<p>The two facts most often tested: Direct Connect takes a long time to provision, so \"we need this " +
      "connection today\" is a VPN even if Direct Connect is the eventual goal; and Direct Connect is " +
      "private but <em>not encrypted</em>, so a requirement for consistent latency <em>and</em> encryption " +
      "means a VPN running over Direct Connect. A VPN is also the standard <strong>backup</strong> for a " +
      "Direct Connect link, and two Direct Connect connections at different locations is the highly " +
      "available answer where budget allows.</p>" +
      "<p>At scale, a <strong>Transit Gateway</strong> becomes the hub: one attachment per VPC, one Direct " +
      "Connect gateway attachment for on-premises, and route tables to keep environments apart.</p>",
    facts: [
      "<strong>Cluster</strong> placement group for lowest latency HPC; <strong>spread</strong> for critical instances that must not share hardware; <strong>partition</strong> for large distributed data systems.",
      "EFA plus a cluster placement group is the answer whenever MPI or tightly coupled HPC appears.",
      "Direct Connect gives consistent latency and dedicated bandwidth but takes weeks to provision.",
      "<strong>Direct Connect is not encrypted</strong> — run a VPN over it when encryption is required.",
      "A Site-to-Site VPN is the quick option and the standard Direct Connect backup.",
      "Transit Gateway is the hub for many VPCs plus on-premises, and supports route-table segmentation.",
      "Spread placement groups allow a maximum of seven instances per AZ."
    ],
    trap:
      "<p>Beware picking Direct Connect purely because a question says \"high bandwidth\". If it also says " +
      "the migration must start this week, or that it is a one-off transfer of a few hundred terabytes, " +
      "the answer is a VPN or the <strong>Snow family</strong> instead. Direct Connect's lead time is a " +
      "deliberate disqualifier in exam scenarios.</p>",
    source: '<a href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/placement-groups.html" target="_blank" rel="noopener">Placement groups</a>'
  },

  {
    id: "perf-08",
    domain: "Design High-Performing Architectures",
    title: "Analytics and data pipelines",
    minutes: 4,
    body:
      "<p>Analytics questions on this exam are service-selection questions. Each service answers one " +
      "sentence:</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Need</th><th>Service</th></tr>" +
      "<tr><td>Ingest a real-time stream with ordering and replay</td><td><strong>Kinesis Data Streams</strong></td></tr>" +
      "<tr><td>Land streaming data into S3/Redshift/OpenSearch with no code</td><td><strong>Data Firehose</strong></td></tr>" +
      "<tr><td>SQL over a live stream</td><td><strong>Managed Service for Apache Flink</strong></td></tr>" +
      "<tr><td>Ad-hoc SQL over files already in S3</td><td><strong>Athena</strong></td></tr>" +
      "<tr><td>Discover schemas and run serverless ETL</td><td><strong>AWS Glue</strong></td></tr>" +
      "<tr><td>Petabyte-scale warehouse for repeated BI queries</td><td><strong>Redshift</strong></td></tr>" +
      "<tr><td>Spark, Hive or Hadoop on a cluster</td><td><strong>EMR</strong></td></tr>" +
      "<tr><td>Search and log analytics with dashboards</td><td><strong>OpenSearch Service</strong></td></tr>" +
      "<tr><td>Dashboards for business users</td><td><strong>QuickSight</strong></td></tr>" +
      "<tr><td>Build a governed data lake quickly</td><td><strong>Lake Formation</strong></td></tr>" +
      "</table></div>" +
      "<p>Two pairings decide most questions. <strong>Athena versus Redshift</strong>: Athena is serverless, " +
      "priced per terabyte scanned, and reads S3 in place — right for occasional queries and log analysis. " +
      "Redshift is a cluster you keep, right for repeated complex joins over structured data and " +
      "consistently fast BI. <strong>Kinesis Data Streams versus Firehose</strong>: Streams when you need " +
      "ordering, replay or several independent consumers; Firehose when the requirement is simply to get " +
      "the data into storage with the least operational overhead.</p>" +
      "<p>Two efficiency facts get asked directly and are worth remembering because they look like trivia " +
      "and are not: converting data to a <strong>columnar format like Parquet</strong> and " +
      "<strong>partitioning</strong> it in S3 dramatically cuts what Athena scans, and therefore what " +
      "Athena costs. <strong>Redshift Spectrum</strong> queries S3 directly from a Redshift cluster, so " +
      "cold data can stay in S3 while hot data stays in the warehouse.</p>" +
      "<p>Redshift's own performance levers are also fair game: the <strong>distribution style</strong> " +
      "(KEY, EVEN, ALL) decides how rows spread across nodes, <strong>sort keys</strong> decide what can " +
      "be skipped, and <strong>RA3 nodes</strong> separate compute from managed storage so each scales " +
      "independently.</p>",
    facts: [
      "<strong>Athena</strong> = serverless SQL on S3, priced per TB scanned. <strong>Redshift</strong> = a warehouse for repeated complex BI.",
      "<strong>Firehose</strong> = zero-code delivery into S3/Redshift/OpenSearch; <strong>Data Streams</strong> = ordering, replay, many consumers.",
      "Parquet plus partitioning is the standard way to cut Athena cost and time.",
      "Glue crawlers populate the Data Catalog that Athena, EMR and Redshift Spectrum all read.",
      "Redshift Spectrum queries S3 without loading it into the cluster.",
      "EMR is the answer when the question names Spark, Hive, Presto or Hadoop.",
      "QuickSight is the BI/dashboard layer, with SPICE as its in-memory engine."
    ],
    trap:
      "<p><strong>OpenSearch versus Athena for logs.</strong> If the requirement is interactive search, " +
      "near-real-time dashboards and alerting over log data, it is OpenSearch. If it is occasional " +
      "querying of archived logs already in S3 at the lowest cost, it is Athena. Both are \"log analytics\" " +
      "— the deciding words are <em>real-time and interactive</em> versus <em>occasional and cheap</em>.</p>",
    source: '<a href="https://docs.aws.amazon.com/whitepapers/latest/aws-overview/analytics.html" target="_blank" rel="noopener">AWS analytics services overview</a>'
  },

  /* ══════════════════  Design Cost-Optimized Architectures  ══════════════════ */

  {
    id: "cost-01",
    domain: "Design Cost-Optimized Architectures",
    title: "How to pay for EC2",
    minutes: 5,
    body:
      "<p>The same instance can cost wildly different amounts depending only on how you commit to it, and " +
      "the exam expects you to match the purchase model to the workload's shape.</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Model</th><th>Discount</th><th>Right for</th></tr>" +
      "<tr><td><strong>On-Demand</strong></td><td>—</td><td>Short, unpredictable, or first-time workloads</td></tr>" +
      "<tr><td><strong>Savings Plans</strong></td><td>Up to 72%</td><td>A committed hourly spend for 1 or 3 years — the flexible default</td></tr>" +
      "<tr><td><strong>Reserved Instances</strong></td><td>Up to 72%</td><td>Steady load; <em>Standard</em> for the deepest discount, <em>Convertible</em> to change family later</td></tr>" +
      "<tr><td><strong>Spot</strong></td><td><strong>Up to 90%</strong></td><td>Interruptible, stateless, fault-tolerant work</td></tr>" +
      "<tr><td><strong>Dedicated Host</strong></td><td>—</td><td>Per-socket or per-core licensing, and hardware-level compliance</td></tr>" +
      "</table></div>" +
      "<p><strong>Spot</strong> is the single biggest lever and the one most often correct. Capacity is " +
      "reclaimed with a <strong>two-minute warning</strong>, so it fits anything that can be interrupted " +
      "and restarted: batch analytics, CI builds, rendering, containerised stateless workers, EMR task " +
      "nodes. It is wrong for a database, a stateful session server, or anything that must not stop. " +
      "\"Fault-tolerant\", \"can be interrupted\", \"flexible start and end times\" are the phrases that " +
      "signal it.</p>" +
      "<p><strong>Savings Plans versus Reserved Instances</strong> is the other regular question. A Compute " +
      "Savings Plan commits you to a dollar amount per hour and applies automatically across instance " +
      "families, sizes, Regions, and even Fargate and Lambda — which makes it the answer whenever a " +
      "question mentions <em>flexibility</em> alongside commitment. An EC2 Instance Savings Plan is " +
      "cheaper still but locks you to a family in a Region. Standard RIs give the deepest discount and " +
      "the least freedom, and can be sold on the Reserved Instance Marketplace.</p>" +
      "<p>The mature answer to most fleets is a <strong>mixed instances policy</strong>: a baseline of " +
      "On-Demand or committed capacity for what must always run, and Spot for the elastic top. An Auto " +
      "Scaling group with a launch template expresses exactly that, drawing from several instance types " +
      "so a single Spot pool drying up does not empty the fleet.</p>" +
      "<p>Two further facts. <strong>Dedicated Hosts</strong> — not Dedicated Instances — are what " +
      "bring-your-own-licence scenarios need, because only a Host exposes the sockets and cores a " +
      "per-core licence is counted against. And a stopped instance still bills for its <strong>EBS " +
      "volumes and Elastic IPs</strong>, which is why \"we stopped the instances but the bill barely " +
      "moved\" is a real scenario with a real answer.</p>",
    facts: [
      "<strong>Spot saves up to 90%</strong> and is reclaimed with a two-minute warning — for interruptible, stateless work only.",
      "Compute Savings Plans are the flexible commitment: any family, size, Region, plus Fargate and Lambda.",
      "Standard RIs are the deepest discount and the least flexible; Convertible RIs can change family.",
      "<strong>Dedicated Hosts</strong>, not Dedicated Instances, are what per-socket and per-core BYOL licensing needs.",
      "A mixed instances policy in an ASG combines On-Demand baseline with Spot for the elastic top.",
      "A stopped instance still incurs EBS and Elastic IP charges.",
      "Spot Fleet and ASG capacity rebalancing reduce interruption impact by diversifying pools."
    ],
    trap:
      "<p>Spot's discount tempts, but read the workload. A question describing a <em>production database</em>, " +
      "a <em>session-holding web tier</em> or anything with \"must remain available\" is not a Spot " +
      "question no matter how much it emphasises cost. Conversely, a question that says \"batch jobs that " +
      "can be restarted\" and offers Reserved Instances as the cost answer is steering you wrong — Spot " +
      "beats an RI substantially for interruptible work.</p>",
    source: '<a href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/instance-purchasing-options.html" target="_blank" rel="noopener">EC2 instance purchasing options</a>'
  },

  {
    id: "cost-02",
    domain: "Design Cost-Optimized Architectures",
    title: "S3 storage classes and lifecycle",
    minutes: 5,
    body:
      "<p>Every S3 class stores the same object with the same durability. What changes is the price of " +
      "keeping it against the price and delay of getting it back.</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Class</th><th>Retrieval</th><th>Minimum duration</th><th>Use for</th></tr>" +
      "<tr><td><strong>Standard</strong></td><td>Immediate</td><td>—</td><td>Frequently accessed</td></tr>" +
      "<tr><td><strong>Intelligent-Tiering</strong></td><td>Immediate</td><td>—</td><td><strong>Unknown or changing</strong> access patterns</td></tr>" +
      "<tr><td><strong>Standard-IA</strong></td><td>Immediate, plus a retrieval fee</td><td>30 days</td><td>Infrequent but needs to be instant</td></tr>" +
      "<tr><td><strong>One Zone-IA</strong></td><td>Immediate, plus a fee</td><td>30 days</td><td>Reproducible data; single AZ, ~20% cheaper</td></tr>" +
      "<tr><td><strong>Glacier Instant Retrieval</strong></td><td>Milliseconds</td><td>90 days</td><td>Archives still queried occasionally</td></tr>" +
      "<tr><td><strong>Glacier Flexible Retrieval</strong></td><td>Minutes to 12 hours</td><td>90 days</td><td>Archive where a wait is acceptable</td></tr>" +
      "<tr><td><strong>Glacier Deep Archive</strong></td><td><strong>12–48 hours</strong></td><td>180 days</td><td>Cheapest — regulatory retention for years</td></tr>" +
      "</table></div>" +
      "<p>The three phrases that pick a class: <strong>\"we do not know the access pattern\"</strong> is " +
      "Intelligent-Tiering, always. <strong>\"Must be retrievable in milliseconds\"</strong> eliminates " +
      "everything below Glacier Instant Retrieval. <strong>\"Retain for seven years, almost certainly " +
      "never read\"</strong> is Deep Archive.</p>" +
      "<p><strong>Intelligent-Tiering</strong> deserves its prominence: for a small per-object monitoring " +
      "fee it moves objects between frequent, infrequent and archive tiers automatically, with no " +
      "retrieval charges and no minimum duration risk. Where a question stresses that access is " +
      "unpredictable or that the team does not want to manage policies, it is the answer.</p>" +
      "<p><strong>Lifecycle policies</strong> are how you express a known pattern: transition to " +
      "Standard-IA at 30 days, to Glacier Flexible Retrieval at 90, expire at 365. They also " +
      "<strong>expire old non-current versions</strong> — the fix for a versioned bucket whose bill keeps " +
      "growing — and clean up <strong>incomplete multipart uploads</strong>, which otherwise accumulate " +
      "invisibly and are charged for. Adding that cleanup rule is a favourite \"what should you do\" " +
      "answer.</p>" +
      "<p>Where the exam mentions minimum durations, it means them: deleting a Standard-IA object after " +
      "10 days still bills for 30. Moving small, short-lived objects to IA can therefore cost <em>more</em> " +
      "than leaving them in Standard.</p>",
    facts: [
      "<strong>Unknown or changing access pattern ⇒ Intelligent-Tiering.</strong>",
      "<strong>Deep Archive is the cheapest</strong>, with a 12–48 hour retrieval and a 180-day minimum.",
      "Standard-IA and One Zone-IA have a <strong>30-day minimum</strong>; Glacier classes 90 days.",
      "One Zone-IA lives in a single AZ — only for data you can reproduce.",
      "Lifecycle rules also expire non-current versions and abort incomplete multipart uploads.",
      "Glacier Instant Retrieval is the archive class with millisecond access.",
      "<strong>S3 Storage Lens</strong> and Storage Class Analysis are how you find what should move."
    ],
    trap:
      "<p>Do not confuse <strong>durability</strong> with <strong>availability</strong>. Every class except " +
      "One Zone-IA stores data across at least three AZs at eleven nines of durability — IA and Glacier " +
      "are not less durable, only less available and slower or dearer to read. A question worried about " +
      "<em>losing</em> data is not answered by \"keep it in Standard\"; a question worried about " +
      "<em>reaching</em> it quickly might be.</p>",
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html" target="_blank" rel="noopener">S3 storage classes</a>'
  },

  {
    id: "cost-03",
    domain: "Design Cost-Optimized Architectures",
    title: "Data transfer: the cost nobody budgets for",
    minutes: 4,
    body:
      "<p>Compute and storage are on the invoice where people expect them. Data transfer is not, and it is " +
      "where exam questions about a surprising bill almost always land. The rules are simple enough to " +
      "memorise:</p>" +
      "<ul>" +
      "<li><strong>Inbound from the internet is free.</strong> Uploading to AWS costs nothing.</li>" +
      "<li><strong>Outbound to the internet is charged per GB</strong>, and is usually the largest line.</li>" +
      "<li><strong>Within one AZ, using private IPs, is free.</strong> Using a public or Elastic IP instead " +
      "is charged even between two instances in the same subnet — a real and easily fixed mistake.</li>" +
      "<li><strong>Across AZs in a Region is charged in both directions.</strong> This is the hidden cost " +
      "of multi-AZ, and the reason chatty services should prefer a same-AZ peer where availability allows.</li>" +
      "<li><strong>Across Regions is charged</strong>, and more.</li>" +
      "<li><strong>To CloudFront from an origin is free</strong>, and CloudFront's own egress is cheaper " +
      "than EC2's.</li>" +
      "</ul>" +
      "<p>Three architectural levers follow directly from those rules, and each is a standard answer:</p>" +
      "<p><strong>Put CloudFront in front of anything serving bytes to the internet.</strong> It cuts " +
      "egress cost and origin load simultaneously, which is why it appears as the correct answer to both " +
      "performance and cost questions about the same architecture.</p>" +
      "<p><strong>Use a gateway VPC endpoint for S3 and DynamoDB.</strong> It is free, and it removes the " +
      "NAT gateway's per-GB data-processing charge for that traffic entirely. A NAT gateway bills both an " +
      "hourly rate and roughly 4.5 cents per gigabyte processed, so a private fleet pulling terabytes " +
      "from S3 through NAT is one of the most common expensive mistakes in the exam's scenarios.</p>" +
      "<p><strong>Keep chatty traffic off the internet path.</strong> Instances talking to each other by " +
      "public IP, or to an AWS service without an endpoint, are paying twice — once for the NAT and once " +
      "for the transfer.</p>" +
      "<p>Direct Connect changes the arithmetic too: outbound data over a Direct Connect link is billed at " +
      "a materially lower per-GB rate than internet egress, so at sustained volume it pays for itself " +
      "beyond any latency benefit.</p>",
    facts: [
      "<strong>Inbound is free; outbound to the internet is the expensive direction.</strong>",
      "Same-AZ traffic over <strong>private</strong> IPs is free; over public or Elastic IPs it is charged.",
      "Cross-AZ traffic is charged <strong>in both directions</strong>.",
      "A NAT gateway charges per hour <em>and</em> per GB processed — a gateway endpoint for S3 removes both for that traffic.",
      "Origin-to-CloudFront transfer is free and CloudFront egress is cheaper than EC2 egress.",
      "Direct Connect egress is billed well below internet egress rates.",
      "Interface endpoints cost per hour and per GB; gateway endpoints (S3, DynamoDB) are free."
    ],
    trap:
      "<p>When a question asks how to reduce the cost of a <em>private</em> fleet pulling large volumes " +
      "from S3, the tempting answers are \"use a smaller instance\" or \"move to IA storage\". Neither " +
      "touches the actual charge, which is NAT gateway data processing. The gateway endpoint is free and " +
      "eliminates it — recognise the NAT gateway as the culprit whenever private subnets and S3 appear in " +
      "the same sentence as a bill.</p>",
    source: '<a href="https://docs.aws.amazon.com/whitepapers/latest/aws-fault-isolation-boundaries/data-transfer-costs.html" target="_blank" rel="noopener">AWS data transfer costs</a>'
  },

  {
    id: "cost-04",
    domain: "Design Cost-Optimized Architectures",
    title: "Right-sizing and serverless economics",
    minutes: 4,
    body:
      "<p>The cheapest resource is the one that is not running, and the second cheapest is the one that is " +
      "the right size. Both are exam answers.</p>" +
      "<p><strong>AWS Compute Optimizer</strong> analyses CloudWatch metrics and recommends instance types, " +
      "EBS volumes, Lambda memory settings and ECS task sizes. When a question asks how to identify " +
      "over-provisioned resources with data rather than guesswork, it is the answer. <strong>Trusted " +
      "Advisor</strong> covers similar ground more broadly, flagging idle load balancers, unattached EBS " +
      "volumes, unassociated Elastic IPs and underused instances — five cost checks are available on " +
      "every account, the full set with Business or Enterprise Support.</p>" +
      "<p>Remember that <strong>CPU utilisation alone under-detects memory pressure</strong>: memory is not " +
      "a default EC2 metric and needs the CloudWatch agent. A scenario where instances look idle on CPU " +
      "but perform badly is usually a memory-bound workload wanting an R-family instance, not a smaller one.</p>" +
      "<p><strong>Serverless changes the shape of the bill</strong> rather than always lowering it. Lambda " +
      "charges per millisecond of execution multiplied by memory, with no charge when idle — which is " +
      "overwhelmingly cheaper for spiky or intermittent work and can be <em>more</em> expensive than a " +
      "reserved EC2 instance at high, constant throughput. The exam's usual framing is intermittent " +
      "workloads, where the answer is Lambda; watch for the rarer question that describes constant " +
      "high-volume processing, where a committed EC2 or Fargate fleet wins.</p>" +
      "<p>Because Lambda's CPU allocation scales with memory, <strong>increasing memory can reduce " +
      "cost</strong> for CPU-bound functions: the function finishes proportionally faster than the price " +
      "rises. That counter-intuitive fact is asked directly.</p>" +
      "<p>The same logic runs through the managed services. <strong>Aurora Serverless v2</strong> scales " +
      "capacity to demand for variable relational load. <strong>DynamoDB on-demand</strong> removes " +
      "capacity planning for spiky traffic, while provisioned with auto scaling is cheaper for steady " +
      "traffic. <strong>Fargate</strong> removes idle host capacity, so a fleet that is mostly idle costs " +
      "less than the EC2 instances it replaces.</p>" +
      "<p>And the simplest lever of all, which the exam does ask about: <strong>turn non-production " +
      "environments off outside working hours</strong>, with a scheduled Auto Scaling action or an " +
      "EventBridge rule calling <code>StopInstances</code>. Development running 168 hours a week when it " +
      "is used for 45 is a two-thirds saving for almost no effort.</p>",
    facts: [
      "<strong>Compute Optimizer</strong> gives data-driven right-sizing recommendations from CloudWatch metrics.",
      "Trusted Advisor flags idle load balancers, unattached volumes and unassociated Elastic IPs.",
      "Memory is <strong>not</strong> a default EC2 metric — it needs the CloudWatch agent.",
      "Lambda CPU scales with memory, so <strong>more memory can be cheaper</strong> for CPU-bound functions.",
      "Lambda wins on intermittent load; steady high-volume load can be cheaper on committed EC2 or Fargate.",
      "Aurora Serverless v2 and DynamoDB on-demand remove capacity planning for variable workloads.",
      "Scheduling non-production environments off outside business hours is the highest-ratio saving available."
    ],
    trap:
      "<p>\"Serverless is always cheaper\" is the belief the exam checks. It is cheaper when utilisation is " +
      "low or unpredictable, because you stop paying for idle. At sustained high utilisation, a Savings " +
      "Plan on right-sized instances usually beats per-request pricing. Read whether the workload is " +
      "described as <em>bursty</em> or <em>constant</em> before choosing.</p>",
    source: '<a href="https://docs.aws.amazon.com/compute-optimizer/latest/ug/what-is-compute-optimizer.html" target="_blank" rel="noopener">AWS Compute Optimizer</a>'
  },

  {
    id: "cost-05",
    domain: "Design Cost-Optimized Architectures",
    title: "Seeing and governing the bill",
    minutes: 4,
    body:
      "<p>You cannot optimise what you cannot attribute, so the exam tests the tools that make spend " +
      "visible and the ones that stop it happening.</p>" +
      "<div class=\"table-scroll\"><table>" +
      "<tr><th>Question</th><th>Tool</th></tr>" +
      "<tr><td>Where has our money gone, and what will next month look like?</td><td><strong>Cost Explorer</strong> — visual analysis and 12-month forecasting</td></tr>" +
      "<tr><td>Alert me before we overspend</td><td><strong>AWS Budgets</strong> — cost, usage, RI/SP utilisation, with actions</td></tr>" +
      "<tr><td>Give me every line item for our own analysis</td><td><strong>Cost and Usage Report</strong> into S3, queried by Athena or QuickSight</td></tr>" +
      "<tr><td>Why did the bill jump yesterday?</td><td><strong>Cost Anomaly Detection</strong></td></tr>" +
      "<tr><td>What obvious waste do we have?</td><td><strong>Trusted Advisor</strong></td></tr>" +
      "<tr><td>What will this cost before I build it?</td><td><strong>AWS Pricing Calculator</strong></td></tr>" +
      "</table></div>" +
      "<p><strong>Cost allocation tags</strong> are the mechanism underneath most of it. Tag resources by " +
      "team, project, environment or cost centre, activate the tags in the billing console, and Cost " +
      "Explorer and the CUR can then break spend down by them. Two facts get tested: tags must be " +
      "<strong>activated</strong> before they appear in cost data, and activation is <strong>not " +
      "retroactive</strong> — data before activation stays unattributed. <strong>Tag Policies</strong> in " +
      "AWS Organizations, and Config rules, are how you enforce that resources are tagged at all.</p>" +
      "<p><strong>AWS Organizations</strong> is the structural answer to multi-account cost questions. " +
      "<strong>Consolidated billing</strong> gives one invoice, and — the part that is actually asked — " +
      "pools usage across accounts so <strong>volume discounts and Reserved Instance or Savings Plan " +
      "coverage apply across the whole organisation</strong>. An unused RI in one account automatically " +
      "benefits another. Add SCPs on top and you can prevent expensive resource types or unapproved " +
      "Regions being used at all, which is cheaper than detecting the spend later.</p>" +
      "<p>A Budget with a <strong>budget action</strong> is the one that closes the loop: on breaching a " +
      "threshold it can apply a restrictive IAM policy or stop instances, rather than only emailing " +
      "someone. When a question asks to <em>prevent</em> overspend rather than merely be told about it, " +
      "that is the distinguishing feature.</p>",
    facts: [
      "<strong>Cost Explorer</strong> analyses and forecasts; <strong>Budgets</strong> alerts and can act; the <strong>CUR</strong> is the raw line-item data.",
      "Cost allocation tags must be <strong>activated</strong> and are <strong>not retroactive</strong>.",
      "Consolidated billing pools volume discounts and RI/Savings Plan coverage across all accounts.",
      "<strong>Budget actions</strong> can apply an IAM policy or stop resources — the answer for <em>preventing</em> overspend.",
      "SCPs can block expensive instance families or unapproved Regions organisation-wide.",
      "Cost Anomaly Detection uses machine learning to flag unusual spend automatically.",
      "The Pricing Calculator estimates before you build; Cost Explorer reports after."
    ],
    trap:
      "<p><strong>Budgets alert. SCPs prevent.</strong> A question saying developers <em>must not be able " +
      "to</em> launch a certain instance type is not answered by a budget alarm, however low the threshold " +
      "— that is a Service Control Policy or an IAM condition. Conversely, a question that only wants " +
      "someone notified at 80% of forecast spend is a Budget, and an SCP would be a wrong, blunter answer.</p>",
    source: '<a href="https://docs.aws.amazon.com/cost-management/latest/userguide/what-is-costmanagement.html" target="_blank" rel="noopener">AWS Cost Management</a>'
  },

  {
    id: "cost-06",
    domain: "Design Cost-Optimized Architectures",
    title: "Cheaper data: databases, migration and transfer",
    minutes: 4,
    body:
      "<p>Data is where cost optimisation gets architectural, because the saving comes from moving it " +
      "somewhere better rather than from buying less of it.</p>" +
      "<p><strong>Database cost shape</strong> differs by service in ways that decide questions. RDS bills " +
      "for the instance whether or not it is busy, so a lightly used database wants a smaller instance, " +
      "Aurora Serverless v2, or — for development — simply stopping it, which RDS permits for up to seven " +
      "days at a time. <strong>RDS storage auto-scaling</strong> avoids paying for headroom you have not " +
      "needed yet. <strong>Read replicas cost a full instance each</strong>, so caching with ElastiCache " +
      "is frequently the cheaper answer to a read-heavy load. And Aurora's I/O-Optimized configuration is " +
      "the answer when a question describes a heavily I/O-bound Aurora cluster with unpredictable I/O " +
      "charges.</p>" +
      "<p><strong>Moving data in</strong> has a threshold that the exam expresses in hours. Over an " +
      "existing connection, <strong>AWS DataSync</strong> moves files to S3, EFS or FSx at up to ten times " +
      "the speed of open-source tooling, with scheduling, verification and encryption. Where the link " +
      "would take weeks, the <strong>Snow family</strong> ships physical devices: <strong>Snowball " +
      "Edge</strong> for tens to hundreds of terabytes, <strong>Snowmobile</strong> for exabyte-scale. The " +
      "rule of thumb the exam applies: if transferring over the network would take longer than about a " +
      "week, use Snow.</p>" +
      "<p><strong>AWS Storage Gateway</strong> is the hybrid answer — keeping on-premises applications " +
      "working while their data lives in S3. <em>File Gateway</em> presents S3 as NFS or SMB, " +
      "<em>Volume Gateway</em> presents iSCSI block storage with cloud backup, and <em>Tape Gateway</em> " +
      "replaces a physical tape library with a virtual one backed by Glacier — which is the answer " +
      "whenever a question mentions retiring tape infrastructure without changing the backup software.</p>" +
      "<p><strong>AWS DMS</strong> migrates databases with minimal downtime, and the <strong>Schema " +
      "Conversion Tool</strong> handles a change of engine — Oracle to Aurora PostgreSQL, say — which is " +
      "usually presented as a licence-cost saving. DMS keeps the source running and replicates ongoing " +
      "changes, so the cutover is short.</p>",
    facts: [
      "RDS instances can be stopped for up to <strong>7 days</strong>; Aurora Serverless v2 scales instead.",
      "Each read replica costs a full instance — a cache is often the cheaper fix for read load.",
      "<strong>DataSync</strong> for network transfers to S3, EFS and FSx; <strong>Snow family</strong> when the link would take weeks.",
      "<strong>Tape Gateway</strong> replaces a physical tape library with Glacier-backed virtual tapes.",
      "File Gateway presents S3 as NFS/SMB; Volume Gateway presents iSCSI blocks.",
      "<strong>DMS</strong> migrates with minimal downtime; <strong>SCT</strong> converts schemas between engines.",
      "RDS storage auto-scaling avoids paying up front for capacity headroom."
    ],
    trap:
      "<p><strong>DataSync versus Storage Gateway</strong> is a one-way-versus-ongoing distinction. DataSync " +
      "is a <em>migration and replication</em> tool: move it, then it is there. Storage Gateway is a " +
      "<em>permanent hybrid presence</em>, keeping on-premises applications reading and writing while the " +
      "data lives in AWS. If the question describes ongoing hybrid access, it is Storage Gateway even " +
      "though DataSync could copy the same files.</p>",
    source: '<a href="https://docs.aws.amazon.com/datasync/latest/userguide/what-is-datasync.html" target="_blank" rel="noopener">AWS DataSync</a>'
  }

];
