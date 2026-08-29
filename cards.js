/* Service and decision flashcards for the AWS Solutions Architect – Associate quiz.
 *
 * Loaded as a classic script — it defines the global CARDS, which app.js reads.
 *
 * The deck is deliberately one-directional: the front states a *requirement*,
 * the way an exam question states one, and the back names the service. That is
 * the direction the exam asks in. The `versus` field carries the neighbouring
 * service the answer is most often confused with, because on SAA-C03 the
 * distractor is nearly always a real service that solves an adjacent problem —
 * so knowing what a service does is worth much less than knowing which word in
 * the scenario rules the other one out.
 *
 * Shape of an entry:
 *   {
 *     id, domain,     // domain must be one of DOMAINS in app.js
 *     category,       // shown as a tag: Compute, Storage, Database, …
 *     front,          // the requirement. HTML allowed. Must NOT contain `service`
 *     service,        // the answer, rendered as a heading
 *     back,           // what it is and when it wins. HTML allowed
 *     versus,         // optional: the service it is confused with. HTML allowed
 *     source          // optional HTML link
 *   }
 */

const CARDS = [

  /* ══════════════════  Design Secure Architectures  ══════════════════ */

  {
    id: "s-01", domain: "Design Secure Architectures", category: "Identity",
    front: "An application on an EC2 instance needs to call AWS APIs without any long-lived credentials stored on the instance.",
    service: "IAM role via an instance profile",
    back: "An instance profile attaches a role to the instance. Temporary credentials appear on the Instance Metadata Service and the SDK picks them up with no configuration, rotating automatically.",
    versus: "<strong>Versus an IAM user access key:</strong> a key is long-lived, must be distributed and rotated by you, and survives being copied off the instance. If an option says \"store the access key\", it is the wrong answer.",
    source: '<a href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/iam-roles-for-amazon-ec2.html" target="_blank" rel="noopener">IAM roles for EC2</a>'
  },
  {
    id: "s-02", domain: "Design Secure Architectures", category: "Identity",
    front: "Employees already in Okta or Entra ID must sign in once and reach 40 AWS accounts with job-appropriate permissions.",
    service: "AWS IAM Identity Center",
    back: "Federates with an external identity provider over SAML with SCIM provisioning, and maps directory groups to <strong>permission sets</strong> that become roles in each assigned member account.",
    versus: "<strong>Versus Cognito:</strong> Cognito is for <em>application end users</em>, not staff reaching the AWS console. Workforce plus many accounts is always Identity Center.",
    source: '<a href="https://docs.aws.amazon.com/singlesignon/latest/userguide/what-is.html" target="_blank" rel="noopener">IAM Identity Center</a>'
  },
  {
    id: "s-03", domain: "Design Secure Architectures", category: "Identity",
    front: "A mobile app with millions of consumers needs sign-up, sign-in with Google and Apple, and then temporary AWS credentials scoped per user.",
    service: "Amazon Cognito (user pool + identity pool)",
    back: "The <strong>user pool</strong> authenticates and issues a JWT; the <strong>identity pool</strong> exchanges that token for temporary IAM credentials, so an S3 policy can use the identity as a key-prefix variable.",
    versus: "<strong>Versus IAM users:</strong> IAM caps at 5,000 users per account and was never intended for customers. \"Millions of users\" always rules IAM out.",
    source: '<a href="https://docs.aws.amazon.com/cognito/latest/developerguide/what-is-amazon-cognito.html" target="_blank" rel="noopener">Amazon Cognito</a>'
  },
  {
    id: "s-04", domain: "Design Secure Architectures", category: "Governance",
    front: "No account in the organisation may use any Region outside two approved ones — not even by its own administrator.",
    service: "Service Control Policy (SCP)",
    back: "Attached at the organization root or an OU, an SCP sets the <strong>ceiling</strong> of what any principal in the account may be granted, including administrators and the member-account root user. It never grants anything.",
    versus: "<strong>Versus an IAM policy:</strong> identity policies can be edited or detached by an account administrator. Only an SCP is a guarantee the account cannot override.",
    source: '<a href="https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_scps.html" target="_blank" rel="noopener">Service control policies</a>'
  },
  {
    id: "s-05", domain: "Design Secure Architectures", category: "Governance",
    front: "Developers may create their own IAM roles, but no role they create may ever exceed a defined set of permissions.",
    service: "Permissions boundary",
    back: "A managed policy attached as a boundary caps a principal's effective permissions to the intersection of its identity policy and the boundary. Condition their <code>iam:CreateRole</code> on attaching it and the cap is inherited.",
    versus: "<strong>Versus an SCP:</strong> an SCP limits <em>accounts</em>; a boundary limits <em>a principal</em>. \"Developers may delegate but not escalate\" is the boundary case.",
    source: '<a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_boundaries.html" target="_blank" rel="noopener">Permissions boundaries</a>'
  },
  {
    id: "s-06", domain: "Design Secure Architectures", category: "Identity",
    front: "A partner in another AWS account needs temporary, auditable read access to a bucket, using their own credentials.",
    service: "Cross-account IAM role with sts:AssumeRole",
    back: "The role's <strong>trust policy</strong> names the partner account as principal; they call <code>AssumeRole</code> and STS returns short-lived credentials. Add an <strong>external ID</strong> when the partner is a third party serving many customers.",
    versus: "<strong>Versus a bucket policy alone:</strong> a bucket policy can grant cross-account access directly, but a role gives a scoped, time-limited session and a clear CloudTrail record of each assumption.",
    source: '<a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/tutorial_cross-account-with-roles.html" target="_blank" rel="noopener">Cross-account roles</a>'
  },
  {
    id: "s-07", domain: "Design Secure Architectures", category: "Networking",
    front: "A single malicious IP address must be blocked from reaching a subnet's instances.",
    service: "Network ACL",
    back: "NACLs are the only VPC firewall that supports <strong>deny</strong> rules. They are stateless, numbered, and evaluated first match wins at the subnet boundary.",
    versus: "<strong>Versus a security group:</strong> security groups are allow-only and stateful. They cannot express \"block this address\" at all — that alone decides the question.",
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html" target="_blank" rel="noopener">Network ACLs</a>'
  },
  {
    id: "s-08", domain: "Design Secure Architectures", category: "Networking",
    front: "Only the web tier may reach the app tier, and instances are replaced constantly by Auto Scaling, so no IP address can be hard-coded.",
    service: "Security group referencing another security group",
    back: "A security group rule can name another security group as its source. Membership is dynamic, so the rule stays correct as instances come and go — the standard three-tier idiom.",
    versus: "<strong>Versus CIDR-based NACL rules:</strong> subnet CIDRs are static and coarse, cannot distinguish two tiers in one subnet, and being stateless need ephemeral-port rules for return traffic.",
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/userguide/security-group-rules.html" target="_blank" rel="noopener">Security group rules</a>'
  },
  {
    id: "s-09", domain: "Design Secure Architectures", category: "Networking",
    front: "Private-subnet instances must reach Amazon S3 without the traffic touching the internet, at no additional cost.",
    service: "Gateway VPC endpoint",
    back: "Available for <strong>S3 and DynamoDB only</strong>. It adds a prefix-list route to the route table, is <strong>free</strong>, and removes NAT gateway data-processing charges for that traffic.",
    versus: "<strong>Versus an interface endpoint:</strong> interface endpoints cover almost every other service, cost per hour and per GB, carry a security group, and — unlike gateway endpoints — <em>can</em> be reached from on-premises.",
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/privatelink/gateway-endpoints.html" target="_blank" rel="noopener">Gateway endpoints</a>'
  },
  {
    id: "s-10", domain: "Design Secure Architectures", category: "Networking",
    front: "A SaaS provider must expose one internal API to dozens of customer VPCs, some with overlapping CIDR ranges, without joining the networks.",
    service: "AWS PrivateLink endpoint service",
    back: "The provider publishes the service behind a Network Load Balancer; each consumer creates an interface endpoint in their own VPC. Nothing is routed between the networks, so <strong>overlapping CIDRs do not matter</strong>.",
    versus: "<strong>Versus VPC peering:</strong> peering merges routable networks, fails outright on overlapping CIDRs, is not transitive, and gives far broader reachability than a single API.",
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/privatelink/privatelink-share-your-services.html" target="_blank" rel="noopener">PrivateLink endpoint services</a>'
  },
  {
    id: "s-11", domain: "Design Secure Architectures", category: "Networking",
    front: "Fifty VPCs plus an on-premises data centre must all reach each other, with environments kept separate by routing.",
    service: "AWS Transit Gateway",
    back: "A regional hub: one attachment per VPC, a Direct Connect gateway attachment for on-premises, and multiple route tables so production and development stay isolated. Transitive by design.",
    versus: "<strong>Versus VPC peering:</strong> peering is not transitive and grows as n(n−1)/2 connections. Past a handful of VPCs, the mesh is the argument for a Transit Gateway.",
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/tgw/what-is-transit-gateway.html" target="_blank" rel="noopener">AWS Transit Gateway</a>'
  },
  {
    id: "s-12", domain: "Design Secure Architectures", category: "Encryption",
    front: "The security team must control who may use an encryption key, audit every use of it, and revoke access to all data encrypted with it.",
    service: "Customer managed KMS key",
    back: "You author the key policy, every call is logged to CloudTrail, rotation is on your schedule, and disabling the key immediately renders all data under it unreadable. Roughly $1 per month plus requests.",
    versus: "<strong>Versus an AWS managed key:</strong> its key policy cannot be edited, it cannot be disabled, and usage is not attributable — so it fails all three requirements.",
    source: '<a href="https://docs.aws.amazon.com/kms/latest/developerguide/concepts.html" target="_blank" rel="noopener">AWS KMS concepts</a>'
  },
  {
    id: "s-13", domain: "Design Secure Architectures", category: "Encryption",
    front: "A regulator demands single-tenant, FIPS 140-3 Level 3 hardware that AWS staff cannot access, with the customer holding the keys.",
    service: "AWS CloudHSM",
    back: "Dedicated hardware security modules in your VPC. AWS manages the appliance, not the keys — you are solely responsible for them, including losing them.",
    versus: "<strong>Versus KMS:</strong> KMS is multi-tenant, managed, and integrated with every AWS service. \"Encrypt with our own keys\" alone means a customer managed KMS key; only single-tenancy or FIPS Level 3 justifies CloudHSM.",
    source: '<a href="https://docs.aws.amazon.com/cloudhsm/latest/userguide/introduction.html" target="_blank" rel="noopener">AWS CloudHSM</a>'
  },
  {
    id: "s-14", domain: "Design Secure Architectures", category: "Encryption",
    front: "A public TLS certificate is needed for a load balancer, free of charge and renewing automatically.",
    service: "AWS Certificate Manager (ACM)",
    back: "Issues and renews public certificates at no cost for ALB, NLB, CloudFront, API Gateway and App Runner. The private key <strong>cannot be exported</strong>, so it only works where AWS terminates TLS.",
    versus: "<strong>Versus ACM Private CA:</strong> if the certificate must be installed on an EC2 instance or on-premises host, you need Private CA or an imported certificate — and imported certificates do not auto-renew.",
    source: '<a href="https://docs.aws.amazon.com/acm/latest/userguide/acm-services.html" target="_blank" rel="noopener">Services integrated with ACM</a>'
  },
  {
    id: "s-15", domain: "Design Secure Architectures", category: "Secrets",
    front: "A database password must be rotated every 30 days with no custom code and no application downtime.",
    service: "AWS Secrets Manager",
    back: "The only AWS service that rotates credentials as a managed feature, with rotation functions supplied for RDS, Aurora, Redshift and DocumentDB. Secrets can also be replicated cross-Region.",
    versus: "<strong>Versus Parameter Store:</strong> SecureString parameters are encrypted and standard ones are free, but nothing rotates. <strong>Rotation ⇒ Secrets Manager; cost or plain config ⇒ Parameter Store.</strong>",
    source: '<a href="https://docs.aws.amazon.com/secretsmanager/latest/userguide/rotating-secrets.html" target="_blank" rel="noopener">Rotating secrets</a>'
  },
  {
    id: "s-16", domain: "Design Secure Architectures", category: "Operations",
    front: "Administrators need shell access to private instances with no bastion, no inbound port, no SSH keys, and a recording of every session.",
    service: "AWS Systems Manager Session Manager",
    back: "The SSM agent makes an <em>outbound</em> connection, so nothing is opened inbound. Access is governed by IAM and session output can stream to S3 or CloudWatch Logs.",
    versus: "<strong>Versus a bastion host:</strong> a bastion still needs an inbound port, a public subnet, key distribution and patching — and records nothing by default.",
    source: '<a href="https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager.html" target="_blank" rel="noopener">Session Manager</a>'
  },
  {
    id: "s-17", domain: "Design Secure Architectures", category: "Storage security",
    front: "It must be impossible for any bucket in an account to become publicly readable, whatever a bucket policy or ACL says.",
    service: "S3 Block Public Access (account level)",
    back: "A switch that overrides every bucket policy and ACL in the account. On by default for new buckets, and genuinely preventive rather than a convention someone can forget.",
    versus: "<strong>Versus an AWS Config rule:</strong> Config <em>detects</em> a public bucket after it exists. Block Public Access stops it happening at all.",
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-block-public-access.html" target="_blank" rel="noopener">S3 Block Public Access</a>'
  },
  {
    id: "s-18", domain: "Design Secure Architectures", category: "Storage security",
    front: "A regulator requires records that nobody — not an administrator, not the root user — can delete for seven years.",
    service: "S3 Object Lock in compliance mode",
    back: "Write-once-read-many retention that no principal can override for the retention period. Requires <strong>versioning</strong> on the bucket.",
    versus: "<strong>Versus governance mode:</strong> governance mode is deliberately overridable by a principal with <code>s3:BypassGovernanceRetention</code>. If the question says \"not even an administrator\", it is compliance mode.",
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock-overview.html" target="_blank" rel="noopener">S3 Object Lock</a>'
  },
  {
    id: "s-19", domain: "Design Secure Architectures", category: "Storage security",
    front: "Content in a bucket must be reachable only through the CDN distribution, never by a direct bucket URL.",
    service: "CloudFront Origin Access Control (OAC)",
    back: "Gives the distribution a signed identity; the bucket policy then grants read access to that distribution alone, so the bucket stays entirely private.",
    versus: "<strong>Versus Origin Access Identity:</strong> OAI is the legacy predecessor. OAC is the current answer and additionally supports SSE-KMS and all Regions.",
    source: '<a href="https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html" target="_blank" rel="noopener">Restricting access to an S3 origin</a>'
  },
  {
    id: "s-20", domain: "Design Secure Architectures", category: "Storage security",
    front: "A customer must be able to download one private object for the next hour, without having any AWS identity.",
    service: "S3 presigned URL",
    back: "The application signs a URL with its own credentials and an expiry. The URL carries the signature, so no identity or credential is needed by the recipient. Also the standard way to let a browser upload straight into a bucket.",
    versus: "<strong>Versus making the bucket public:</strong> public exposes everything to everyone with no expiry and no audit. A presigned URL is scoped to one object and one time window.",
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html" target="_blank" rel="noopener">Presigned URLs</a>'
  },
  {
    id: "s-21", domain: "Design Secure Architectures", category: "Detection",
    front: "Detect compromised instances and anomalous API activity across 25 accounts, with no agent installed anywhere.",
    service: "Amazon GuardDuty",
    back: "Agentless threat detection reading CloudTrail management events, VPC Flow Logs and DNS logs. Enable organization-wide from a delegated administrator and findings centralise automatically.",
    versus: "<strong>Versus Amazon Inspector:</strong> Inspector finds <em>vulnerabilities</em> — unpatched CVEs in instances and images. GuardDuty finds <em>active threats</em>. Different questions entirely.",
    source: '<a href="https://docs.aws.amazon.com/guardduty/latest/ug/what-is-guardduty.html" target="_blank" rel="noopener">Amazon GuardDuty</a>'
  },
  {
    id: "s-22", domain: "Design Secure Architectures", category: "Detection",
    front: "Find out whether any of 900 buckets contain personally identifiable information, and be alerted when new PII is uploaded.",
    service: "Amazon Macie",
    back: "Machine learning and pattern matching that discovers sensitive data — names, card numbers, credentials — inside S3 objects, with continuous automated discovery.",
    versus: "<strong>Versus AWS Config:</strong> Config evaluates the bucket's <em>configuration</em> — encryption, public access. It never looks inside the objects.",
    source: '<a href="https://docs.aws.amazon.com/macie/latest/user/what-is-macie.html" target="_blank" rel="noopener">Amazon Macie</a>'
  },
  {
    id: "s-23", domain: "Design Secure Architectures", category: "Detection",
    front: "Prove which principal deleted a resource, and separately prove a resource's configuration never drifted from the approved baseline.",
    service: "AWS CloudTrail + AWS Config",
    back: "<strong>CloudTrail = who did what</strong>, with identity, time, source IP and parameters for every API call. <strong>Config = what it looks like and how it changed</strong>, with a configuration timeline and rule evaluation.",
    versus: "<strong>Versus VPC Flow Logs:</strong> Flow Logs record packet metadata — accepted and rejected connections — and can never name the principal behind an API call.",
    source: '<a href="https://docs.aws.amazon.com/config/latest/developerguide/WhatIsConfig.html" target="_blank" rel="noopener">What is AWS Config</a>'
  },
  {
    id: "s-24", domain: "Design Secure Architectures", category: "Edge protection",
    front: "Block SQL injection attempts and rate-limit a source IP flooding an Application Load Balancer, using managed rules.",
    service: "AWS WAF",
    back: "Layer 7 filtering attached to CloudFront, ALB, API Gateway, AppSync or Cognito. AWS managed rule groups cover injection and common exploits; rate-based rules block a source IP over a threshold.",
    versus: "<strong>Versus Shield Advanced:</strong> Shield is for volumetric DDoS, adding a response team and cost protection. WAF is what writes application-layer rules — and WAF <strong>cannot attach to an NLB</strong>.",
    source: '<a href="https://docs.aws.amazon.com/waf/latest/developerguide/waf-chapter.html" target="_blank" rel="noopener">AWS WAF</a>'
  },

  /* ══════════════════  Design Resilient Architectures  ══════════════════ */

  {
    id: "r-01", domain: "Design Resilient Architectures", category: "Database HA",
    front: "A relational database must survive an Availability Zone failure with automatic failover and no administrative action.",
    service: "RDS Multi-AZ deployment",
    back: "A synchronous standby in a second AZ. On failure the DNS endpoint switches automatically in roughly 60–120 seconds. In the classic single-standby deployment the standby serves no traffic.",
    versus: "<strong>Versus a read replica:</strong> replicas are asynchronous, readable, and must be <em>promoted manually</em>. <strong>Multi-AZ = availability. Read replica = read scaling.</strong> Both is often the right answer.",
    source: '<a href="https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html" target="_blank" rel="noopener">Multi-AZ deployments</a>'
  },
  {
    id: "r-02", domain: "Design Resilient Architectures", category: "Database HA",
    front: "Reporting queries are slowing down the production relational database, and reports may read slightly stale data.",
    service: "RDS read replica",
    back: "An asynchronously replicated, readable copy — same Region or another one. Point the reporting workload at it and the primary is untouched. Up to 15 replicas on Aurora.",
    versus: "<strong>Versus a Multi-AZ standby:</strong> the standby is not readable and exists for failover. Pointing reports at it is a standing exam distractor.",
    source: '<a href="https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_ReadRepl.html" target="_blank" rel="noopener">Working with read replicas</a>'
  },
  {
    id: "r-03", domain: "Design Resilient Architectures", category: "Database HA",
    front: "A relational workload needs cross-Region recovery with an RPO of seconds and an RTO of about a minute.",
    service: "Aurora Global Database",
    back: "Storage-level replication to secondary Regions with typical lag under a second, and promotion of a secondary in roughly a minute. The standard answer for a tight relational cross-Region RTO.",
    versus: "<strong>Versus cross-Region snapshot copies:</strong> snapshots give an RPO equal to the copy interval and an RTO of however long a restore takes — hours, not minutes.",
    source: '<a href="https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database.html" target="_blank" rel="noopener">Aurora Global Database</a>'
  },
  {
    id: "r-04", domain: "Design Resilient Architectures", category: "Database HA",
    front: "Users on three continents must all read and write the same key-value data with low latency, converging automatically.",
    service: "DynamoDB global tables",
    back: "Multi-Region, multi-active replication. Every Region holds a full replica accepting reads and writes, with last-writer-wins conflict resolution.",
    versus: "<strong>Versus DAX in each Region:</strong> DAX is a regional read cache — writes would still cross the ocean to the single table's Region.",
    source: '<a href="https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GlobalTables.html" target="_blank" rel="noopener">Global tables</a>'
  },
  {
    id: "r-05", domain: "Design Resilient Architectures", category: "Decoupling",
    front: "A producer overwhelms a consumer fleet at peak and work is being dropped; uploads must always succeed and processing catch up later.",
    service: "Amazon SQS",
    back: "A durable buffer between the two. The producer writes and returns immediately; consumers poll at their own rate. Scale the consumer Auto Scaling group on queue depth, not CPU.",
    versus: "<strong>Versus SNS:</strong> a queue is <em>pull, delivered to one consumer</em>. A topic is <em>push, delivered to every subscriber</em>. If several systems must each react, one queue cannot do it.",
    source: '<a href="https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html" target="_blank" rel="noopener">Amazon SQS</a>'
  },
  {
    id: "r-06", domain: "Design Resilient Architectures", category: "Decoupling",
    front: "One order event must reach billing, fulfilment and analytics, each able to fail or lag without affecting the others.",
    service: "SNS topic fanning out to one SQS queue per consumer",
    back: "The topic delivers a copy to every subscription; each consumer's own queue gives it a durable, independent backlog. The canonical fan-out pattern.",
    versus: "<strong>Versus a single shared queue:</strong> a queue delivers each message to exactly one consumer, so the three systems would compete and each see roughly a third of the orders.",
    source: '<a href="https://docs.aws.amazon.com/sns/latest/dg/sns-common-scenarios.html" target="_blank" rel="noopener">SNS fanout</a>'
  },
  {
    id: "r-07", domain: "Design Resilient Architectures", category: "Decoupling",
    front: "Transactions per customer account must be processed in the exact order submitted, with no duplicates, at 200 messages a second.",
    service: "SQS FIFO queue",
    back: "Strict ordering within a <strong>message group</strong> plus deduplication. Using the account ID as the group ID preserves per-customer order while different customers process in parallel. 300 msg/s ungrouped, 3,000 batched.",
    versus: "<strong>Versus a standard queue:</strong> standard queues are best-effort ordering and <em>at-least-once</em> delivery, so consumers must be idempotent and order is not guaranteed.",
    source: '<a href="https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues.html" target="_blank" rel="noopener">FIFO queues</a>'
  },
  {
    id: "r-08", domain: "Design Resilient Architectures", category: "Decoupling",
    front: "A single poison message keeps failing and blocking the rest of the queue from being processed.",
    service: "Dead-letter queue",
    back: "After <code>maxReceiveCount</code> failed receives, the message is moved aside so processing continues. Also the first place to look when messages seem to vanish.",
    versus: "<strong>Versus raising the visibility timeout:</strong> that fixes messages being processed <em>twice</em> because a job outruns the timeout. It does nothing for a message that will never succeed.",
    source: '<a href="https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html" target="_blank" rel="noopener">Dead-letter queues</a>'
  },
  {
    id: "r-09", domain: "Design Resilient Architectures", category: "Events",
    front: "Run a job every night at 02:00 with no server to keep healthy and no crontab to maintain.",
    service: "Amazon EventBridge Scheduler",
    back: "Managed cron and rate schedules invoking Lambda, ECS tasks, Step Functions and hundreds of other targets, with retries and a dead-letter queue for failures.",
    versus: "<strong>Versus an SQS delay queue:</strong> delays cap at 15 minutes, so a daily schedule is not expressible, and a self-re-enqueueing message drifts and fails silently.",
    source: '<a href="https://docs.aws.amazon.com/scheduler/latest/UserGuide/what-is-scheduler.html" target="_blank" rel="noopener">EventBridge Scheduler</a>'
  },
  {
    id: "r-10", domain: "Design Resilient Architectures", category: "Events",
    front: "React automatically whenever an AWS service itself emits an event, such as an EC2 state change or an RDS failover.",
    service: "Amazon EventBridge",
    back: "An event bus with content-based routing over the event's JSON. AWS services publish to the default bus, and rules dispatch matching events to targets. Also supports SaaS partners, schema registry and archive/replay.",
    versus: "<strong>Versus SNS:</strong> SNS fans a message out to subscribers but has no rule engine matching on event content, and does not receive AWS service events natively.",
    source: '<a href="https://docs.aws.amazon.com/eventbridge/latest/userguide/eb-what-is.html" target="_blank" rel="noopener">Amazon EventBridge</a>'
  },
  {
    id: "r-11", domain: "Design Resilient Architectures", category: "Events",
    front: "A seven-step business process has its retries, branching and error handling scattered across Lambda functions, and nobody can tell where a run is.",
    service: "AWS Step Functions",
    back: "The sequence, retries, catchers, waits, parallelism and branching live in a state machine definition, and the execution history shows exactly where every run is and what it did.",
    versus: "<strong>Versus chaining with SNS or SQS:</strong> chaining moves the coupling into topics and queues without giving any central view of progress or declarative retry logic.",
    source: '<a href="https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html" target="_blank" rel="noopener">AWS Step Functions</a>'
  },
  {
    id: "r-12", domain: "Design Resilient Architectures", category: "Events",
    front: "500,000 records a second, two independent teams each processing the whole stream, and the ability to reprocess the last 48 hours.",
    service: "Amazon Kinesis Data Streams",
    back: "An ordered, replayable log. Multiple consumers read independently at their own position, and retention runs from 24 hours up to 365 days, so replay after a bug fix is just rewinding.",
    versus: "<strong>Versus Amazon Data Firehose:</strong> Firehose is a zero-code <em>delivery</em> pipeline into S3, Redshift or OpenSearch. There is no consumer position to rewind and no independent consumers.",
    source: '<a href="https://docs.aws.amazon.com/streams/latest/dev/introduction.html" target="_blank" rel="noopener">Kinesis Data Streams</a>'
  },
  {
    id: "r-13", domain: "Design Resilient Architectures", category: "Scaling",
    front: "An instance whose application process has crashed keeps passing EC2 status checks and is never replaced.",
    service: "Auto Scaling group with ELB health checks",
    back: "The default EC2 health check only reports hypervisor and reachability, which a crashed application passes. Switching the group's health check type to ELB makes it act on the load balancer's verdict — and replace the instance.",
    versus: "<strong>Versus a target group health check alone:</strong> that stops traffic reaching the instance, but without the ELB health check type the Auto Scaling group never terminates and replaces it.",
    source: '<a href="https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-health-checks.html" target="_blank" rel="noopener">Auto Scaling health checks</a>'
  },
  {
    id: "r-14", domain: "Design Resilient Architectures", category: "Scaling",
    front: "Load rises every weekday at 09:00 and reactive scaling is always fifteen minutes too late.",
    service: "Predictive scaling",
    back: "Machine learning over historical load provisions capacity <em>ahead</em> of a recurring cycle, rather than reacting to an alarm after demand has already arrived.",
    versus: "<strong>Versus scheduled scaling:</strong> scheduled actions are the right answer when the pattern is <em>known and fixed</em> — a batch window, a sale. Predictive is for recurring patterns it can learn.",
    source: '<a href="https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-predictive-scaling.html" target="_blank" rel="noopener">Predictive scaling</a>'
  },
  {
    id: "r-15", domain: "Design Resilient Architectures", category: "Load balancing",
    front: "Traffic must be routed to different target groups based on the URL path and the Host header.",
    service: "Application Load Balancer",
    back: "Layer 7 routing on host, path, header, query string, method and source IP, plus WAF integration, Cognito or OIDC authentication, redirects and fixed responses.",
    versus: "<strong>Versus a Network Load Balancer:</strong> the NLB is layer 4 and sees only protocol and port. It cannot read a URL, and WAF cannot attach to it.",
    source: '<a href="https://docs.aws.amazon.com/elasticloadbalancing/latest/application/introduction.html" target="_blank" rel="noopener">Application Load Balancer</a>'
  },
  {
    id: "r-16", domain: "Design Resilient Architectures", category: "Load balancing",
    front: "A client firewall allowlists IP addresses, the protocol is UDP, and latency must be single-digit milliseconds.",
    service: "Network Load Balancer",
    back: "Layer 4, with a <strong>static IP per Availability Zone</strong> and Elastic IP support, millions of requests a second, TCP and UDP, source IP preservation, and the front end for a PrivateLink endpoint service.",
    versus: "<strong>Versus an ALB:</strong> an ALB has a changing DNS name, no static IP, and no UDP. Any of those three words in a question settles it.",
    source: '<a href="https://docs.aws.amazon.com/elasticloadbalancing/latest/network/introduction.html" target="_blank" rel="noopener">Network Load Balancer</a>'
  },
  {
    id: "r-17", domain: "Design Resilient Architectures", category: "Routing",
    front: "Send traffic to the primary Region normally and automatically to a standby Region when a health check fails.",
    service: "Route 53 failover routing",
    back: "A primary record with a health check and a secondary record. While the check passes the primary is returned; when it fails the secondary is. The standard active/passive DNS DR pattern.",
    versus: "<strong>Versus weighted routing:</strong> weights split traffic by percentage for canaries and blue/green. A 0% weight is never returned but nothing promotes it on an outage.",
    source: '<a href="https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy-failover.html" target="_blank" rel="noopener">Failover routing</a>'
  },
  {
    id: "r-18", domain: "Design Resilient Architectures", category: "Routing",
    front: "European users' data must be served from Europe for regulatory reasons, regardless of which Region happens to be fastest for them.",
    service: "Route 53 geolocation routing",
    back: "Routes on where the user <em>is</em> — continent, country or US state — which is what compliance, licensing and language requirements need.",
    versus: "<strong>Versus latency routing:</strong> latency routing optimises <em>performance</em> and may send a user anywhere. <strong>Latency = performance; geolocation = rules.</strong>",
    source: '<a href="https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy-geo.html" target="_blank" rel="noopener">Geolocation routing</a>'
  },
  {
    id: "r-19", domain: "Design Resilient Architectures", category: "Routing",
    front: "The zone apex example.com must point at an Application Load Balancer, with no charge for the DNS queries.",
    service: "Route 53 alias record",
    back: "Points directly at an AWS resource — ALB, CloudFront, S3 website endpoint, API Gateway — is free to query, and is the only record type usable <strong>at the zone apex</strong>.",
    versus: "<strong>Versus a CNAME:</strong> DNS forbids a CNAME at the zone apex, and CNAME queries are billed. \"Point the root domain at a load balancer\" is always an alias.",
    source: '<a href="https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/resource-record-sets-choosing-alias-non-alias.html" target="_blank" rel="noopener">Alias records</a>'
  },
  {
    id: "r-20", domain: "Design Resilient Architectures", category: "Routing",
    front: "Failover between Regions must complete in seconds, and the client hard-codes two IP addresses that cannot be changed.",
    service: "AWS Global Accelerator",
    back: "Two static <strong>anycast</strong> IPs that never change, traffic entering the AWS backbone at the nearest edge, TCP and UDP support, and network-layer rerouting within seconds when an endpoint group fails.",
    versus: "<strong>Versus Route 53 failover:</strong> DNS failover is bounded by TTL and by resolvers that ignore it — minutes, not seconds — and a hard-coded IP means DNS is never consulted.",
    source: '<a href="https://docs.aws.amazon.com/global-accelerator/latest/dg/what-is-global-accelerator.html" target="_blank" rel="noopener">AWS Global Accelerator</a>'
  },
  {
    id: "r-21", domain: "Design Resilient Architectures", category: "Storage durability",
    front: "A Linux fleet across three Availability Zones must all read and write the same uploaded files, with storage surviving an AZ failure.",
    service: "Amazon EFS",
    back: "Managed NFS mounted concurrently by many instances, with regional storage classes replicating across multiple AZs, growing and shrinking automatically.",
    versus: "<strong>Versus EBS Multi-Attach:</strong> Multi-Attach is limited to instances in the <em>same AZ</em> and needs a cluster-aware filesystem. An ordinary filesystem would corrupt.",
    source: '<a href="https://docs.aws.amazon.com/efs/latest/ug/whatisefs.html" target="_blank" rel="noopener">Amazon EFS</a>'
  },
  {
    id: "r-22", domain: "Design Resilient Architectures", category: "Storage durability",
    front: "Recover data from a single-AZ block volume if its Availability Zone becomes unavailable, with the least operational overhead.",
    service: "EBS snapshots via Amazon Data Lifecycle Manager",
    back: "Snapshots are incremental, stored in S3 across AZs, restorable into any AZ in the Region, and copyable cross-Region for DR. Data Lifecycle Manager automates the schedule and retention.",
    versus: "<strong>Versus changing volume type:</strong> no EBS volume type replicates across Availability Zones. io2 offers higher durability <em>within</em> its AZ, which is a different property.",
    source: '<a href="https://docs.aws.amazon.com/ebs/latest/userguide/snapshot-lifecycle.html" target="_blank" rel="noopener">Data Lifecycle Manager</a>'
  },
  {
    id: "r-23", domain: "Design Resilient Architectures", category: "Storage durability",
    front: "Protect against a developer accidentally deleting objects, with the ability to restore any object to an earlier state.",
    service: "S3 versioning",
    back: "Every overwrite keeps the previous version and a delete writes a delete marker, so the prior state is always retrievable. Pair it with a lifecycle rule expiring non-current versions so cost stays bounded.",
    versus: "<strong>Versus Cross-Region Replication:</strong> replication is disaster recovery and copies the deletion behaviour too. It is not an undo.",
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/Versioning.html" target="_blank" rel="noopener">Using versioning</a>'
  },
  {
    id: "r-24", domain: "Design Resilient Architectures", category: "Storage durability",
    front: "Objects must be copied to a second Region with a contractual 15-minute replication SLA, including objects that already exist.",
    service: "S3 Cross-Region Replication with Replication Time Control",
    back: "CRR handles the second Region and <strong>RTC</strong> carries the 15-minute SLA with replication metrics. Versioning is required on both buckets, and <strong>S3 Batch Replication</strong> copies the pre-existing objects.",
    versus: "<strong>Versus CRR alone:</strong> without RTC there is no SLA, and without Batch Replication the objects that existed before it was enabled are never copied.",
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/replication-time-control.html" target="_blank" rel="noopener">S3 Replication Time Control</a>'
  },

  /* ══════════════════  Design High-Performing Architectures  ══════════════════ */

  {
    id: "p-01", domain: "Design High-Performing Architectures", category: "Compute",
    front: "Event-driven work that is bursty, idle much of the time, and always finishes within fifteen minutes.",
    service: "AWS Lambda",
    back: "Serverless functions billed per millisecond of execution, scaling automatically, with nothing charged while idle. Memory 128 MB to 10 GB, and CPU scales with memory.",
    versus: "<strong>Versus Fargate:</strong> the <strong>15-minute hard limit</strong> is the exam's most useful elimination. Anything longer is Fargate, ECS, EC2 or Batch, however attractive \"serverless\" sounds.",
    source: '<a href="https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html" target="_blank" rel="noopener">Lambda quotas</a>'
  },
  {
    id: "p-02", domain: "Design High-Performing Architectures", category: "Compute",
    front: "Containers with no instances to patch, size or scale, and no requirement for Kubernetes.",
    service: "Amazon ECS on AWS Fargate",
    back: "Serverless container compute: you declare CPU and memory per task and AWS runs it. No hosts, no capacity to plan, no idle instances.",
    versus: "<strong>Versus EKS:</strong> if the question says Kubernetes, existing Helm charts or portability to another cloud, it is EKS. \"Least operational overhead\" with no Kubernetes mentioned is ECS on Fargate.",
    source: '<a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/AWS_Fargate.html" target="_blank" rel="noopener">AWS Fargate</a>'
  },
  {
    id: "p-03", domain: "Design High-Performing Architectures", category: "Compute",
    front: "Irregularly arriving jobs that each run 45 to 90 minutes, with compute that scales from zero and no cluster to manage.",
    service: "AWS Batch",
    back: "Jobs are submitted to a queue and Batch provisions a Fargate or EC2 compute environment to match it, scaling back to zero when the queue empties. Works with Spot for a further discount.",
    versus: "<strong>Versus Amazon EMR:</strong> EMR is for distributed frameworks — Spark, Hive, Presto, Hadoop — and a long-running cluster is idle capacity by definition.",
    source: '<a href="https://docs.aws.amazon.com/batch/latest/userguide/what-is-batch.html" target="_blank" rel="noopener">AWS Batch</a>'
  },
  {
    id: "p-04", domain: "Design High-Performing Architectures", category: "Compute",
    front: "The first request to a function after a quiet period takes over two seconds while later ones are fast.",
    service: "Lambda provisioned concurrency",
    back: "Keeps a configured number of execution environments initialised and warm, so there is no cold start. Configured against a published version or alias, never <code>$LATEST</code>.",
    versus: "<strong>Versus reserved concurrency:</strong> reserved concurrency <em>caps</em> how many instances may run, to protect a downstream database. Similar names, opposite jobs.",
    source: '<a href="https://docs.aws.amazon.com/lambda/latest/dg/provisioned-concurrency.html" target="_blank" rel="noopener">Provisioned concurrency</a>'
  },
  {
    id: "p-05", domain: "Design High-Performing Architectures", category: "Compute",
    front: "A workload swapping constantly with a 600 GB working set, while CPU utilisation stays low.",
    service: "Memory optimised instances (R, X, z families)",
    back: "Swapping with idle CPU is the signature of a memory-bound workload. R and X families give the RAM to hold the working set. Note that memory is <strong>not</strong> a default EC2 metric — install the CloudWatch agent to see it.",
    versus: "<strong>Versus the C family:</strong> compute optimised adds vCPUs, which the scenario says are already underused. Matching the family to the actual bottleneck is the whole question.",
    source: '<a href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/memory-optimized-instances.html" target="_blank" rel="noopener">Memory optimized instances</a>'
  },
  {
    id: "p-06", domain: "Design High-Performing Architectures", category: "Storage performance",
    front: "A 200 GiB volume must sustain 12,000 IOPS at the lowest cost.",
    service: "gp3 EBS volume",
    back: "gp3 provisions IOPS and throughput <strong>independently of size</strong>, up to 16,000 IOPS and 1,000 MB/s, and costs about 20% less per GB than gp2. The sensible default for almost everything.",
    versus: "<strong>Versus gp2:</strong> gp2 gives 3 IOPS per GiB, so 12,000 IOPS would need a 4 TiB volume — paying for twenty times the storage actually needed. <strong>Versus io2:</strong> only correct above 16,000 IOPS, or for sub-millisecond latency or Multi-Attach.",
    source: '<a href="https://docs.aws.amazon.com/ebs/latest/userguide/general-purpose.html" target="_blank" rel="noopener">General purpose SSD volumes</a>'
  },
  {
    id: "p-07", domain: "Design High-Performing Architectures", category: "Storage performance",
    front: "Scratch space needing the highest possible IOPS, where losing the data on stop or termination is acceptable.",
    service: "EC2 instance store",
    back: "Local NVMe physically attached to the host — millions of IOPS on I-family instances. <strong>Ephemeral</strong>: lost on stop, terminate or host failure. Right for caches, buffers and replicated shards.",
    versus: "<strong>Versus EBS:</strong> EBS persists independently of the instance and can be snapshotted. Any question about durability rules instance store out immediately.",
    source: '<a href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/InstanceStorage.html" target="_blank" rel="noopener">Instance store</a>'
  },
  {
    id: "p-08", domain: "Design High-Performing Architectures", category: "Storage performance",
    front: "A Windows fleet needs a shared file store over SMB with Active Directory permissions and DFS namespaces.",
    service: "Amazon FSx for Windows File Server",
    back: "A fully managed native Windows filesystem: SMB, AWS Managed Microsoft AD or self-managed domain integration, NTFS ACLs, shadow copies and DFS.",
    versus: "<strong>Versus EFS:</strong> EFS speaks NFS only, so Windows clients cannot mount it natively and there is no NTFS ACL model. <strong>Windows and SMB always means FSx.</strong>",
    source: '<a href="https://docs.aws.amazon.com/fsx/latest/WindowsGuide/what-is.html" target="_blank" rel="noopener">FSx for Windows File Server</a>'
  },
  {
    id: "p-09", domain: "Design High-Performing Architectures", category: "Storage performance",
    front: "An HPC or machine-learning cluster needs hundreds of GB/s over a filesystem, processing data that lives in an S3 bucket.",
    service: "Amazon FSx for Lustre",
    back: "A high-performance parallel filesystem that can be <strong>linked directly to an S3 bucket</strong>, presenting objects as files, processing them at HPC speed and writing results back.",
    versus: "<strong>Versus EFS:</strong> EFS is a general-purpose elastic NFS filesystem. It does not reach Lustre's throughput and has no S3 linkage.",
    source: '<a href="https://docs.aws.amazon.com/fsx/latest/LustreGuide/what-is.html" target="_blank" rel="noopener">FSx for Lustre</a>'
  },
  {
    id: "p-10", domain: "Design High-Performing Architectures", category: "Storage performance",
    front: "Users on the other side of the world upload 8 GB files that are slow and fail near completion, forcing a full restart.",
    service: "Multipart upload with S3 Transfer Acceleration",
    back: "Multipart splits the file into parts uploaded in parallel and retried individually — mandatory above 5 GB anyway — while Transfer Acceleration routes the upload via the nearest CloudFront edge onto the AWS backbone.",
    versus: "<strong>Versus CloudFront:</strong> CloudFront optimises content going <em>outward</em>. Transfer Acceleration is the S3 feature that uses the same edge network for <em>inbound</em> transfers.",
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/transfer-acceleration.html" target="_blank" rel="noopener">Transfer Acceleration</a>'
  },
  {
    id: "p-11", domain: "Design High-Performing Architectures", category: "Caching",
    front: "Static images and video served worldwide from one Region are slow for distant users, and origin bandwidth costs are high.",
    service: "Amazon CloudFront",
    back: "Caches at 400+ edge locations, cutting latency, origin load and egress cost at once — origin-to-CloudFront transfer is free and CloudFront egress is cheaper than EC2's. Cache behaviours are per path pattern.",
    versus: "<strong>Versus Global Accelerator:</strong> Global Accelerator does <em>not cache</em>. It accelerates TCP and UDP over the backbone and is for non-HTTP protocols and fast multi-Region failover.",
    source: '<a href="https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html" target="_blank" rel="noopener">Amazon CloudFront</a>'
  },
  {
    id: "p-12", domain: "Design High-Performing Architectures", category: "Caching",
    front: "A read-heavy database is saturated because the same few thousand rows are queried constantly, and reads must be sub-millisecond.",
    service: "Amazon ElastiCache for Redis",
    back: "In-memory caching with sub-millisecond reads, replication and Multi-AZ failover, rich data structures and TTL. Also the standard external store for session state.",
    versus: "<strong>Versus Memcached:</strong> choose Redis whenever the question mentions persistence, replication, failover, pub/sub or anything more structured than a key and a string. Memcached is a plain, multi-threaded object cache.",
    source: '<a href="https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/SelectEngine.html" target="_blank" rel="noopener">Comparing ElastiCache engines</a>'
  },
  {
    id: "p-13", domain: "Design High-Performing Architectures", category: "Caching",
    front: "A DynamoDB-backed leaderboard is read millions of times a minute and needs microsecond response times.",
    service: "DynamoDB Accelerator (DAX)",
    back: "A write-through in-memory cache built specifically for DynamoDB, taking reads from single-digit milliseconds to <strong>microseconds</strong>. API-compatible, so the change is swapping the client.",
    versus: "<strong>Versus ElastiCache:</strong> ElastiCache would work but needs cache-management and invalidation code. DAX does it natively — if the table is DynamoDB and the word is microseconds, it is DAX.",
    source: '<a href="https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DAX.html" target="_blank" rel="noopener">DynamoDB Accelerator</a>'
  },
  {
    id: "p-14", domain: "Design High-Performing Architectures", category: "Caching",
    front: "An API returns reference data that changes once a day, but every request still invokes the backend function and database.",
    service: "API Gateway stage caching",
    back: "Caches responses at the API layer keyed by request parameters, so repeated requests never reach the backend at all. Enabled as a stage setting with a configurable TTL — no code change.",
    versus: "<strong>Versus HTTP APIs:</strong> HTTP APIs are cheaper and slightly faster but support <em>no response caching</em>. Switching to one would remove this option entirely.",
    source: '<a href="https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-caching.html" target="_blank" rel="noopener">API Gateway caching</a>'
  },
  {
    id: "p-15", domain: "Design High-Performing Architectures", category: "Database",
    front: "Key-value access at effectively unlimited scale with consistent single-digit-millisecond latency and no capacity planning.",
    service: "Amazon DynamoDB",
    back: "Serverless NoSQL, multi-AZ by default. On-demand mode for unpredictable traffic, provisioned with auto scaling for steady traffic. Items cap at 400 KB — put large payloads in S3 and store the pointer.",
    versus: "<strong>Versus RDS:</strong> choose relational when the question names joins, transactions across tables, or ad-hoc reporting SQL. \"Millions of requests per second\" and \"flexible schema\" are DynamoDB.",
    source: '<a href="https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html" target="_blank" rel="noopener">Amazon DynamoDB</a>'
  },
  {
    id: "p-16", domain: "Design High-Performing Architectures", category: "Database",
    front: "Throttling on a table despite plenty of provisioned capacity, where the partition key is the current date.",
    service: "High-cardinality partition key (hot partition fix)",
    back: "A single partition is capped at 1,000 WCU and 3,000 RCU whatever the table is provisioned for. Low-cardinality keys concentrate traffic on one partition. Fix with a high-cardinality key, or write sharding by appending a suffix.",
    versus: "<strong>Versus adding capacity:</strong> table-level capacity cannot lift a single partition's hard limit, so scaling up changes nothing. This is a data-model problem, not a capacity one.",
    source: '<a href="https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html" target="_blank" rel="noopener">Designing partition keys</a>'
  },
  {
    id: "p-17", domain: "Design High-Performing Architectures", category: "Database",
    front: "An existing 200-million-item table must now be queried by an attribute that is not part of its key, without recreating the table.",
    service: "Global secondary index (GSI)",
    back: "Can be added at any time and uses a completely different partition key, with its own capacity. Eventually consistent only, which is usually acceptable.",
    versus: "<strong>Versus a local secondary index:</strong> an LSI must be created <em>with the table</em> and must share its partition key. \"Existing table\" rules it out every time.",
    source: '<a href="https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GSI.html" target="_blank" rel="noopener">Global secondary indexes</a>'
  },
  {
    id: "p-18", domain: "Design High-Performing Architectures", category: "Database",
    front: "A MySQL-compatible relational database needing far better performance and much faster failover, without changing the application.",
    service: "Amazon Aurora",
    back: "MySQL- and PostgreSQL-compatible, storing six copies across three AZs on a self-healing distributed volume, storage auto-scaling to 128 TiB, up to 15 replicas, and a reader endpoint that load balances across them.",
    versus: "<strong>Versus RDS:</strong> RDS supports more engines — Oracle, SQL Server, Db2, MariaDB — so it is the answer when the engine is not MySQL or PostgreSQL. Otherwise Aurora wins on performance and failover time.",
    source: '<a href="https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/CHAP_AuroraOverview.html" target="_blank" rel="noopener">Amazon Aurora</a>'
  },
  {
    id: "p-19", domain: "Design High-Performing Architectures", category: "Database",
    front: "Queries traversing a highly interconnected dataset, such as \"who do my connections know, within three degrees\".",
    service: "Amazon Neptune",
    back: "A purpose-built graph database. Multi-hop traversals in Gremlin, openCypher or SPARQL run in milliseconds where an equivalent relational join degrades sharply. Social graphs, recommendations and fraud rings.",
    versus: "<strong>Versus RDS with recursive CTEs:</strong> it works, but performance falls away with depth and breadth. Relationship traversal as the primary access pattern is the signal to leave relational.",
    source: '<a href="https://docs.aws.amazon.com/neptune/latest/userguide/intro.html" target="_blank" rel="noopener">Amazon Neptune</a>'
  },
  {
    id: "p-20", domain: "Design High-Performing Architectures", category: "Analytics",
    front: "Occasional ad-hoc SQL over log files already sitting in S3, with no infrastructure to provision.",
    service: "Amazon Athena",
    back: "Serverless SQL reading S3 in place, priced per <strong>terabyte scanned</strong>. Converting to Parquet and partitioning the data are the two standard ways to cut both time and cost dramatically.",
    versus: "<strong>Versus Redshift:</strong> Redshift is a warehouse you keep, right for repeated complex joins and consistently fast dashboards. Athena is right for occasional queries at the lowest fixed cost.",
    source: '<a href="https://docs.aws.amazon.com/athena/latest/ug/what-is.html" target="_blank" rel="noopener">Amazon Athena</a>'
  },
  {
    id: "p-21", domain: "Design High-Performing Architectures", category: "Analytics",
    front: "Interactive full-text search over logs, near-real-time dashboards, and alerting when error rates rise.",
    service: "Amazon OpenSearch Service",
    back: "Search and log analytics with OpenSearch Dashboards for visualisation and built-in alerting on query results. The combination of search, dashboards and alerts is what distinguishes it.",
    versus: "<strong>Versus Athena:</strong> both are \"log analytics\". The deciding words are <em>real-time and interactive</em> (OpenSearch) versus <em>occasional and cheap</em> over archived logs (Athena).",
    source: '<a href="https://docs.aws.amazon.com/opensearch-service/latest/developerguide/what-is.html" target="_blank" rel="noopener">Amazon OpenSearch Service</a>'
  },
  {
    id: "p-22", domain: "Design High-Performing Architectures", category: "Analytics",
    front: "2 TB of logs a day must land in S3 in near real time, converted to Parquet, with no consumer code and no shards to manage.",
    service: "Amazon Data Firehose",
    back: "A fully managed delivery pipeline that buffers on a size or time threshold and writes to S3, Redshift, OpenSearch or Splunk, with built-in record format conversion to Parquet using a Glue Data Catalog schema.",
    versus: "<strong>Versus Kinesis Data Streams:</strong> Data Streams gives ordering, replay and independent consumers — at the price of managing shards and writing a consumer. \"Least operational overhead\" points to Firehose.",
    source: '<a href="https://docs.aws.amazon.com/firehose/latest/dev/what-is-this-service.html" target="_blank" rel="noopener">Amazon Data Firehose</a>'
  },
  {
    id: "p-23", domain: "Design High-Performing Architectures", category: "Networking",
    front: "Forty instances running MPI need the lowest possible inter-node latency and the highest network throughput.",
    service: "Cluster placement group with Elastic Fabric Adapter",
    back: "A cluster placement group packs instances onto closely coupled hardware in one AZ for lowest latency and up to 100 Gbps between them; an EFA adds OS-bypass networking, which is what lets MPI scale.",
    versus: "<strong>Versus a spread placement group:</strong> spread deliberately separates instances onto distinct hardware for fault isolation — the opposite requirement. Partition groups suit large distributed data systems like Cassandra and HDFS.",
    source: '<a href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/placement-groups.html" target="_blank" rel="noopener">Placement groups</a>'
  },
  {
    id: "p-24", domain: "Design High-Performing Architectures", category: "Networking",
    front: "A hybrid link needing consistent low latency, 10 Gbps of dedicated bandwidth, and encryption of all traffic.",
    service: "AWS Direct Connect with a VPN over it",
    back: "Direct Connect supplies the dedicated circuit and consistent latency; because it is <strong>private but not encrypted</strong>, an IPsec VPN over the top adds the encryption. MACsec is the alternative on supporting links.",
    versus: "<strong>Versus a Site-to-Site VPN alone:</strong> a VPN rides the public internet with variable latency and caps around 1.25 Gbps per tunnel. But it provisions in minutes, so \"we need this today\" still means VPN.",
    source: '<a href="https://docs.aws.amazon.com/directconnect/latest/UserGuide/encryption-in-transit.html" target="_blank" rel="noopener">Direct Connect encryption in transit</a>'
  },

  /* ══════════════════  Design Cost-Optimized Architectures  ══════════════════ */

  {
    id: "c-01", domain: "Design Cost-Optimized Architectures", category: "Purchasing",
    front: "A checkpointed batch job with no fixed deadline that can be interrupted and resumed.",
    service: "EC2 Spot Instances",
    back: "Up to <strong>90% off</strong> On-Demand, reclaimed with a two-minute warning. Diversify across instance types and Availability Zones so one pool drying up does not stall the job.",
    versus: "<strong>Versus Reserved Instances:</strong> RIs commit to paying for every hour of the term. For interruptible work Spot beats an RI substantially — but a production database or session-holding web tier is never a Spot workload.",
    source: '<a href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-spot-instances.html" target="_blank" rel="noopener">Spot Instances</a>'
  },
  {
    id: "c-02", domain: "Design Cost-Optimized Architectures", category: "Purchasing",
    front: "A steady three-year compute baseline that will migrate between instance families and partly onto serverless containers.",
    service: "Compute Savings Plan",
    back: "Commits to a dollar amount per hour and applies automatically across <strong>any family, size or Region, plus Fargate and Lambda</strong>. Up to 66% at three years — near a Standard RI without fixing the fleet's shape.",
    versus: "<strong>Versus an EC2 Instance Savings Plan:</strong> cheaper still, but locked to one family in one Region and no Fargate coverage. <strong>Versus Standard RIs:</strong> deepest discount, least flexibility.",
    source: '<a href="https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html" target="_blank" rel="noopener">AWS Savings Plans</a>'
  },
  {
    id: "c-03", domain: "Design Cost-Optimized Architectures", category: "Purchasing",
    front: "Bring-your-own database licences counted per physical socket and per core, with visibility of the underlying hardware.",
    service: "EC2 Dedicated Hosts",
    back: "A physical server allocated to you, exposing sockets, cores and host ID — which is what per-socket and per-core licensing must be counted against. Also satisfies hardware-level compliance requirements.",
    versus: "<strong>Versus Dedicated Instances:</strong> Dedicated Instances give hardware isolation but <em>not</em> visibility of sockets and cores, so BYOL licensing cannot be satisfied. The distinction is the whole question.",
    source: '<a href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/dedicated-hosts-overview.html" target="_blank" rel="noopener">Dedicated Hosts</a>'
  },
  {
    id: "c-04", domain: "Design Cost-Optimized Architectures", category: "Purchasing",
    front: "Twenty non-production instances run continuously but are only used 08:00–18:00 on weekdays.",
    service: "Scheduled scaling or an EventBridge stop/start rule",
    back: "50 useful hours out of 168 means roughly <strong>70% of the cost is idle</strong>. A scheduled Auto Scaling action, or an EventBridge rule calling <code>StopInstances</code>, removes it with no architectural change.",
    versus: "<strong>Versus Reserved Instances:</strong> an RI commits to paying for all 168 hours. Committing to capacity used 30% of the time optimises the wrong thing entirely.",
    source: '<a href="https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-scheduled-scaling.html" target="_blank" rel="noopener">Scheduled scaling</a>'
  },
  {
    id: "c-05", domain: "Design Cost-Optimized Architectures", category: "Storage cost",
    front: "Objects whose access pattern is unpredictable and changes over time, all needing millisecond availability.",
    service: "S3 Intelligent-Tiering",
    back: "Monitors each object and moves it between frequent, infrequent and archive tiers automatically, with <strong>no retrieval charges and no minimum duration</strong>, for a small per-object monitoring fee.",
    versus: "<strong>Versus a lifecycle rule to Standard-IA:</strong> IA carries a retrieval fee and a 30-day minimum, so blanket-moving objects that turn out to be hot can cost <em>more</em> than leaving them in Standard.",
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/intelligent-tiering-overview.html" target="_blank" rel="noopener">S3 Intelligent-Tiering</a>'
  },
  {
    id: "c-06", domain: "Design Cost-Optimized Architectures", category: "Storage cost",
    front: "Seven years of regulatory retention, essentially never read, where a 12-hour retrieval window is acceptable.",
    service: "S3 Glacier Deep Archive",
    back: "The cheapest storage AWS offers. Standard retrieval up to 12 hours, bulk up to 48, with a 180-day minimum duration that is irrelevant against a seven-year retention.",
    versus: "<strong>Versus Glacier Instant Retrieval:</strong> Instant gives millisecond access at a higher storage price — right for archives still queried occasionally, wasteful when nobody reads them.",
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html" target="_blank" rel="noopener">S3 storage classes</a>'
  },
  {
    id: "c-07", domain: "Design Cost-Optimized Architectures", category: "Storage cost",
    front: "Storage cost on a versioning-enabled bucket has tripled although the number of current objects is unchanged.",
    service: "Lifecycle rules for non-current versions and incomplete multipart uploads",
    back: "Every overwrite retains the old version, and abandoned multipart uploads leave parts that are billed but invisible in a normal listing. Expire non-current versions after a retention period and abort incomplete uploads after 7 days.",
    versus: "<strong>Versus disabling versioning:</strong> versioning cannot be disabled once enabled, only suspended — and deleting every old version throws away the recovery capability it was enabled for.",
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/lifecycle-configuration-examples.html" target="_blank" rel="noopener">Lifecycle configuration examples</a>'
  },
  {
    id: "c-08", domain: "Design Cost-Optimized Architectures", category: "Data transfer",
    front: "A large and growing NAT gateway data-processing charge, caused by private instances pulling terabytes from object and NoSQL storage.",
    service: "Gateway VPC endpoints for S3 and DynamoDB",
    back: "Free, route-table based, and they take that traffic off the NAT gateway entirely — removing the per-GB processing charge and keeping it on the AWS network. The single most common cost fix in exam scenarios.",
    versus: "<strong>Versus a NAT instance:</strong> replacing the gateway with a self-managed instance swaps a per-GB charge for something you must size, patch and make highly available, and it bottlenecks at volume.",
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/privatelink/gateway-endpoints.html" target="_blank" rel="noopener">Gateway endpoints</a>'
  },
  {
    id: "c-09", domain: "Design Cost-Optimized Architectures", category: "Data transfer",
    front: "Two instances in the same subnet are being billed for traffic between them.",
    service: "Private IP addressing within an Availability Zone",
    back: "Same-AZ traffic over <strong>private</strong> IPs is free; the same traffic over a public or Elastic IP is charged. Cross-AZ traffic is charged in both directions, and inbound from the internet is always free.",
    versus: "<strong>Versus assuming all internal traffic is free:</strong> it is not. Chatty cross-AZ services and public-IP addressing inside a VPC are both real, recurring line items.",
    source: '<a href="https://docs.aws.amazon.com/whitepapers/latest/aws-fault-isolation-boundaries/data-transfer-costs.html" target="_blank" rel="noopener">Data transfer costs</a>'
  },
  {
    id: "c-10", domain: "Design Cost-Optimized Architectures", category: "Compute cost",
    front: "An internal API takes 20,000 requests a day in short bursts and sits idle overnight on two always-on instances.",
    service: "AWS Lambda behind Amazon API Gateway",
    back: "Billing per millisecond of execution with nothing charged while idle turns a mostly idle fleet into a few dollars a month. Note that raising memory can <em>lower</em> cost for CPU-bound functions, because CPU scales with it.",
    versus: "<strong>Versus committed EC2:</strong> serverless is not always cheaper. At sustained high utilisation, a Savings Plan on right-sized instances usually wins. Read whether the load is <em>bursty</em> or <em>constant</em>.",
    source: '<a href="https://docs.aws.amazon.com/lambda/latest/dg/lambda-billing.html" target="_blank" rel="noopener">Lambda billing</a>'
  },
  {
    id: "c-11", domain: "Design Cost-Optimized Architectures", category: "Compute cost",
    front: "Four hundred instances are suspected of being over-provisioned, and the team wants recommendations from measured utilisation rather than guesswork.",
    service: "AWS Compute Optimizer",
    back: "Machine learning over CloudWatch history producing specific instance-type recommendations for EC2, Auto Scaling groups, EBS volumes, Lambda functions and ECS services, each with an expected saving and performance risk.",
    versus: "<strong>Versus Trusted Advisor:</strong> Trusted Advisor flags obvious waste — idle load balancers, unattached volumes, unassociated Elastic IPs — but does not produce sized recommendations from utilisation history.",
    source: '<a href="https://docs.aws.amazon.com/compute-optimizer/latest/ug/what-is-compute-optimizer.html" target="_blank" rel="noopener">AWS Compute Optimizer</a>'
  },
  {
    id: "c-12", domain: "Design Cost-Optimized Architectures", category: "Database cost",
    front: "A reporting cluster is busy for two hours each morning and nearly idle the rest of the day, but is sized for the peak.",
    service: "Aurora Serverless v2",
    back: "Scales capacity in fine increments between a configured minimum and maximum, so you pay for what is used without losing peak performance or maintaining a schedule.",
    versus: "<strong>Versus stopping the cluster:</strong> Aurora and RDS clusters can only be stopped for <strong>7 days</strong> before restarting automatically, and the database is unavailable to anyone needing an off-peak query.",
    source: '<a href="https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-serverless-v2.html" target="_blank" rel="noopener">Aurora Serverless v2</a>'
  },
  {
    id: "c-13", domain: "Design Cost-Optimized Architectures", category: "Database cost",
    front: "A read-heavy database where 80% of reads request the same small set of rows, and the team is about to add three replicas.",
    service: "ElastiCache in front of the database",
    back: "Each read replica costs a <strong>full database instance</strong>. A cache costs a fraction and absorbs the great majority of a hot working set, improving latency at the same time. Evaluate it first.",
    versus: "<strong>Versus a Multi-AZ standby:</strong> a classic RDS Multi-AZ standby serves <em>no</em> read traffic. Any option claiming reads can be offloaded to it is simply wrong.",
    source: '<a href="https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/elasticache-use-cases.html" target="_blank" rel="noopener">ElastiCache use cases</a>'
  },
  {
    id: "c-14", domain: "Design Cost-Optimized Architectures", category: "Governance",
    front: "Finance must attribute spend per project across 30 accounts and be alerted before a project exceeds its allocation.",
    service: "Cost allocation tags with AWS Budgets",
    back: "Tag resources by project and <strong>activate</strong> the tag key in the billing console so Cost Explorer and the CUR can group by it; then set per-project budgets with threshold alerts. Activation is <strong>not retroactive</strong>.",
    versus: "<strong>Versus Cost Explorer alone:</strong> Cost Explorer analyses and forecasts but does not alert. Budgets alert, and <strong>budget actions</strong> can apply a restrictive IAM policy to actually prevent overspend.",
    source: '<a href="https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/cost-alloc-tags.html" target="_blank" rel="noopener">Cost allocation tags</a>'
  },
  {
    id: "c-15", domain: "Design Cost-Optimized Architectures", category: "Governance",
    front: "It must be impossible for developers to launch very large GPU instance types in sandbox accounts, not merely detected afterwards.",
    service: "Service Control Policy denying the instance types",
    back: "Denying <code>ec2:RunInstances</code> with a condition on <code>ec2:InstanceType</code> makes the API call fail for every principal in the account, so the instance is never launched and never billed.",
    versus: "<strong>Versus a Budget alert:</strong> <strong>Budgets alert; SCPs prevent.</strong> If the requirement says \"must not be able to\", no threshold is low enough — it is an SCP or an IAM condition.",
    source: '<a href="https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_scps_examples_ec2.html" target="_blank" rel="noopener">Example SCPs for EC2</a>'
  },
  {
    id: "c-16", domain: "Design Cost-Optimized Architectures", category: "Governance",
    front: "One invoice across 30 accounts, with volume discounts and unused commitment benefit shared between them.",
    service: "AWS Organizations consolidated billing",
    back: "Pools usage across every member account, so tiered volume discounts apply to the aggregate and an unused Reserved Instance or Savings Plan in one account automatically benefits another.",
    versus: "<strong>Versus buying commitments per account:</strong> that actively works against efficiency — it fragments the pool and strands unused coverage in whichever account bought it.",
    source: '<a href="https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/consolidated-billing.html" target="_blank" rel="noopener">Consolidated billing</a>'
  },
  {
    id: "c-17", domain: "Design Cost-Optimized Architectures", category: "Migration",
    front: "300 TB must reach cloud object storage from a site whose 200 Mbps link is also needed for daily business.",
    service: "AWS Snowball Edge",
    back: "Physical devices shipped to the site, loaded locally and returned to AWS for import. The rule of thumb: if a network transfer would take more than about a week, use the Snow family. Snowmobile handles exabyte scale.",
    versus: "<strong>Versus AWS DataSync:</strong> DataSync is the right tool for network transfers — up to ten times faster than open-source tooling, with scheduling and verification — but it cannot create bandwidth the link does not have.",
    source: '<a href="https://docs.aws.amazon.com/snowball/latest/developer-guide/whatisedge.html" target="_blank" rel="noopener">AWS Snowball Edge</a>'
  },
  {
    id: "c-18", domain: "Design Cost-Optimized Architectures", category: "Migration",
    front: "Retire a physical tape library while the existing on-premises backup software keeps writing to tape devices over iSCSI.",
    service: "AWS Storage Gateway Tape Gateway",
    back: "Presents a <strong>virtual tape library</strong> over iSCSI, so the backup application is unchanged. Virtual tapes are stored in S3 and archived to Glacier Flexible Retrieval or Deep Archive.",
    versus: "<strong>Versus File Gateway:</strong> File Gateway presents S3 as NFS or SMB file shares — useful for hybrid file access, but it does not present tape devices, so the backup software would have to be reconfigured.",
    source: '<a href="https://docs.aws.amazon.com/storagegateway/latest/tgw/WhatIsStorageGateway.html" target="_blank" rel="noopener">Tape Gateway</a>'
  }

];
