/* Practice question bank for the AWS Solutions Architect – Associate quiz.
 *
 * Loaded as a classic script — it defines the global QUESTIONS, which app.js
 * reads. Everything downstream (counter, progress strip, per-domain breakdown,
 * scoring) derives from this array, so questions can be added or removed freely.
 *
 * Shape of an entry:
 *   {
 *     id, domain,                  // domain must be one of DOMAINS in app.js
 *     skills: [],                  // sub-topics, for reference
 *     question,                    // HTML allowed
 *     snippet,                     // optional, rendered verbatim
 *     options: [4 or 5 strings],   // HTML allowed
 *     answer,                      // an index, or an array of indices for
 *                                  // multiple response ("Choose TWO")
 *     explanation,                 // HTML allowed
 *     notes: [{ letter, text }],   // why the tempting wrong answers are tempting.
 *                                  // A note must never point at a correct answer.
 *     source                       // HTML allowed
 *   }
 *
 * Multiple response questions carry an array in `answer`; app.js derives the
 * "Choose TWO" badge and the picking behaviour from its length, so there is no
 * separate flag to keep in step.
 *
 * SAA-C03 is written almost entirely as scenarios: a workload, a constraint,
 * and options that would all technically function. Prefer that form. A question
 * that can be answered by recognising a definition is not pulling its weight.
 */

const QUESTIONS = [

  /* ══════════════════  Design Secure Architectures  ══════════════════ */

  {
    id: 1,
    domain: "Design Secure Architectures",
    skills: ["IAM roles", "EC2 credentials"],
    question:
      "An application on EC2 instances in an Auto Scaling group needs to read objects from an S3 " +
      "bucket. The current deployment bakes an IAM user's access key into the AMI. The security team " +
      "wants credentials that rotate automatically and never appear on disk. What should the solutions " +
      "architect do?",
    options: [
      "Store the access key in AWS Secrets Manager and have the application fetch it at start-up",
      "Move the access key into a Systems Manager Parameter Store SecureString and read it in user data",
      "Create an IAM role with the required S3 permissions and attach it to the instances through an instance profile",
      "Generate a new access key on a monthly schedule with a Lambda function and push it to the instances"
    ],
    answer: 2,
    explanation:
      "An <strong>IAM role attached via an instance profile</strong> is the intended mechanism. The SDK " +
      "picks the credentials up from the Instance Metadata Service, they are short-lived, AWS rotates " +
      "them automatically, and nothing is ever written to disk or into the AMI. This is the answer to " +
      "essentially every \"an application needs to call an AWS service\" question.",
    notes: [
      { letter: "A", text: "Secrets Manager can rotate a database password, but an IAM access key still exists and is still a long-lived credential the application handles. A role removes the credential entirely." },
      { letter: "B", text: "Parameter Store does not rotate anything, and user data is visible through the instance metadata — this is arguably worse than the AMI." },
      { letter: "D", text: "Building your own key-rotation pipeline is exactly the operational overhead roles exist to remove, and there is still a key to leak between rotations." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/iam-roles-for-amazon-ec2.html" target="_blank" rel="noopener">IAM roles for Amazon EC2</a>'
  },

  {
    id: 2,
    domain: "Design Secure Architectures",
    skills: ["Security groups", "NACLs"],
    question:
      "Instances in a private subnet can send outbound requests, but responses never arrive. The " +
      "security group allows all outbound traffic. A custom network ACL on the subnet allows outbound " +
      "on ports 80 and 443 and inbound on port 443 only. What is the most likely cause?",
    options: [
      "The network ACL is stateless and has no inbound rule for the ephemeral port range",
      "The security group is stateless and needs a matching inbound rule",
      "The subnet route table is missing a route to the internet gateway",
      "The instances have no public IP address assigned"
    ],
    answer: 0,
    explanation:
      "Network ACLs are <strong>stateless</strong>: the reply to an allowed outbound request is evaluated " +
      "independently and needs its own inbound rule. Responses arrive on an <strong>ephemeral port</strong> " +
      "(typically 1024–65535), not on 80 or 443, so an inbound rule allowing only 443 drops them. This " +
      "is the single most common NACL misconfiguration.",
    notes: [
      { letter: "B", text: "Security groups are stateful — a reply to an allowed outbound request is automatically permitted. That is precisely the difference being tested here." },
      { letter: "C", text: "A missing route would prevent the outbound request from leaving at all; the scenario says outbound traffic works." },
      { letter: "D", text: "Private-subnet instances reach the internet through a NAT gateway and are not supposed to have public IPs." }
    ],
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html" target="_blank" rel="noopener">Network ACLs</a>'
  },

  {
    id: 3,
    domain: "Design Secure Architectures",
    skills: ["S3 access control", "CloudFront"],
    question:
      "A company serves private video files from an S3 bucket through Amazon CloudFront. Users have " +
      "discovered the direct S3 URLs and are downloading files while bypassing CloudFront entirely. The " +
      "content must remain reachable only through the distribution. What should the architect implement?",
    options: [
      "Enable S3 Block Public Access and add the CloudFront IP ranges to the bucket policy",
      "Enable S3 server-side encryption with KMS so objects cannot be read directly",
      "Move the objects into S3 Glacier Flexible Retrieval so direct download is not possible",
      "Configure Origin Access Control and update the bucket policy to allow only the distribution"
    ],
    answer: 3,
    explanation:
      "<strong>Origin Access Control (OAC)</strong> gives the distribution a signed identity, and the " +
      "bucket policy grants read access to that distribution alone. The bucket stays entirely private, " +
      "so a direct S3 URL returns Access Denied while CloudFront continues to serve the content. OAC " +
      "replaced the older Origin Access Identity and supports SSE-KMS and all Regions.",
    notes: [
      { letter: "A", text: "Block Public Access is right in spirit but the second half is wrong: maintaining CloudFront's edge IP ranges in a bucket policy is unmanageable and AWS does not support it as an origin-access mechanism." },
      { letter: "B", text: "Encryption at rest is transparent to an authorised caller — it changes nothing about who may download the object." },
      { letter: "C", text: "Glacier changes retrieval latency, not access control, and would break CloudFront delivery too." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html" target="_blank" rel="noopener">Restricting access to an S3 origin</a>'
  },

  {
    id: 4,
    domain: "Design Secure Architectures",
    skills: ["Organizations", "SCPs"],
    question:
      "A company with 40 AWS accounts in AWS Organizations must guarantee that no workload can be " +
      "deployed outside eu-west-1 and eu-central-1, including by account administrators. What is the " +
      "most effective control?",
    options: [
      "Attach an IAM permissions boundary to every role in every account restricting the Region",
      "Apply a Service Control Policy at the organization root denying actions outside the approved Regions",
      "Create an AWS Config rule that detects and deletes resources created in other Regions",
      "Use IAM policies with an aws:RequestedRegion condition attached to each IAM group"
    ],
    answer: 1,
    explanation:
      "A <strong>Service Control Policy</strong> sets the maximum available permissions for every " +
      "principal in every attached account — including the account's own administrators and, in member " +
      "accounts, the root user. Denying actions where <code>aws:RequestedRegion</code> is outside the " +
      "approved list at the organization root enforces it once, everywhere, and cannot be overridden " +
      "locally.",
    notes: [
      { letter: "A", text: "Permissions boundaries work, but must be attached to every principal individually and can be omitted when a new role is created — the guarantee leaks." },
      { letter: "C", text: "Config detects and remediates after the fact. The requirement is prevention, and a deletion pipeline is both slower and riskier." },
      { letter: "D", text: "Identity policies on groups can be bypassed by an administrator who edits or detaches them, and they miss roles that are not in those groups." }
    ],
    source: '<a href="https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_scps.html" target="_blank" rel="noopener">Service control policies</a>'
  },

  {
    id: 5,
    domain: "Design Secure Architectures",
    skills: ["S3 bucket policies", "Encryption in transit"],
    question:
      "An auditor requires that objects in an S3 bucket can only be uploaded over an encrypted " +
      "connection and only when server-side encryption with a KMS key is requested. Which two bucket " +
      "policy conditions achieve this? (Choose TWO.)",
    options: [
      "Allow s3:PutObject when s3:x-amz-acl equals private",
      "Deny s3:PutObject when aws:SecureTransport is false",
      "Deny s3:GetObject when aws:SourceVpc is absent",
      "Deny s3:PutObject when s3:x-amz-server-side-encryption is not aws:kms",
      "Allow s3:PutObject only when s3:signatureversion equals AWS4-HMAC-SHA256"
    ],
    answer: [1, 3],
    explanation:
      "Two explicit denies express the two requirements exactly. <code>aws:SecureTransport: false</code> " +
      "matches any request that did not arrive over HTTPS, so denying it enforces encryption in transit. " +
      "<code>s3:x-amz-server-side-encryption</code> carries the encryption header the uploader asked " +
      "for, so denying uploads where it is not <code>aws:kms</code> enforces encryption at rest with the " +
      "required key type. Deny statements are the right shape here because they cannot be worked around " +
      "by a permissive identity policy.",
    notes: [
      { letter: "A", text: "An ACL condition governs object ownership and visibility, not encryption of any kind." },
      { letter: "C", text: "Restricting reads to a VPC is a sound control but addresses neither requirement, and the requirement is about uploads." },
      { letter: "E", text: "Signature version is about request authentication, and SigV4 is already mandatory — it says nothing about transport or storage encryption." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/amazon-s3-policy-keys.html" target="_blank" rel="noopener">S3 policy condition keys</a>'
  },

  {
    id: 6,
    domain: "Design Secure Architectures",
    skills: ["VPC endpoints", "Private connectivity"],
    question:
      "EC2 instances in private subnets download several terabytes a month from Amazon S3 through a NAT " +
      "gateway. Security wants the traffic never to leave the AWS network, and finance wants the NAT " +
      "data-processing charge for it removed. What should the architect do?",
    options: [
      "Create an interface VPC endpoint for Amazon S3 and route traffic through it",
      "Move the instances to public subnets and assign them Elastic IP addresses",
      "Create a gateway VPC endpoint for Amazon S3 and add it to the private subnets' route tables",
      "Enable S3 Transfer Acceleration on the bucket and update the application endpoint"
    ],
    answer: 2,
    explanation:
      "A <strong>gateway VPC endpoint</strong> for S3 adds a prefix-list route so the traffic goes " +
      "straight to S3 over the AWS network instead of out through the NAT gateway. It satisfies both " +
      "requirements at once: the traffic never touches the internet, and gateway endpoints are " +
      "<strong>free</strong>, so the per-GB NAT data-processing charge for that traffic disappears " +
      "entirely.",
    notes: [
      { letter: "A", text: "An interface endpoint for S3 exists and would keep the traffic private, but it bills per hour and per GB — it does not deliver the cost half of the requirement nearly as well as the free gateway endpoint." },
      { letter: "B", text: "Public subnets and Elastic IPs put the instances on the internet, which is the opposite of the security requirement, and internet egress is still charged." },
      { letter: "D", text: "Transfer Acceleration speeds long-distance uploads through CloudFront edges. It neither keeps traffic off the internet nor reduces NAT charges." }
    ],
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-s3.html" target="_blank" rel="noopener">Gateway endpoints for Amazon S3</a>'
  },

  {
    id: 7,
    domain: "Design Secure Architectures",
    skills: ["Secrets Manager", "Credential rotation"],
    question:
      "An application connects to an Amazon RDS for PostgreSQL database using a password stored in a " +
      "configuration file. Compliance now requires the database credential to be rotated every 30 days " +
      "with no application downtime and no custom rotation code. What should the architect recommend?",
    options: [
      "Store the credential in AWS Secrets Manager and enable managed rotation for the RDS database",
      "Store the credential in Systems Manager Parameter Store as a SecureString with a 30-day expiry policy",
      "Store the credential in an encrypted S3 object and rotate it with a scheduled EventBridge rule",
      "Store the credential in a Lambda environment variable encrypted with a customer managed KMS key"
    ],
    answer: 0,
    explanation:
      "<strong>AWS Secrets Manager</strong> is the only option that rotates credentials as a managed " +
      "feature. For RDS, Aurora, Redshift and DocumentDB it provides the rotation function itself, so " +
      "enabling a 30-day schedule requires no custom code, and the application retrieves the current " +
      "value at connection time so rotation causes no downtime.",
    notes: [
      { letter: "B", text: "Parameter Store encrypts and stores, but has no rotation capability at all — an expiry policy notifies you that a parameter is stale, it does not change it." },
      { letter: "C", text: "This is a custom rotation pipeline, which the requirement explicitly rules out, and an S3 object is a poor place for a credential." },
      { letter: "D", text: "Lambda environment variables are readable by anyone holding lambda:GetFunctionConfiguration, and nothing here rotates the password in the database." }
    ],
    source: '<a href="https://docs.aws.amazon.com/secretsmanager/latest/userguide/rotating-secrets.html" target="_blank" rel="noopener">Rotating secrets</a>'
  },

  {
    id: 8,
    domain: "Design Secure Architectures",
    skills: ["Threat detection", "GuardDuty"],
    question:
      "A security team wants continuous detection of compromised EC2 instances and unusual API activity " +
      "across 25 accounts. They cannot install agents on the instances and want the least operational " +
      "overhead. Which service should they enable?",
    options: [
      "Amazon Inspector, with the findings aggregated in a delegated administrator account",
      "AWS Config with conformance packs deployed to every account",
      "Amazon Macie, enabled organization-wide from the management account",
      "Amazon GuardDuty, enabled organization-wide with a delegated administrator"
    ],
    answer: 3,
    explanation:
      "<strong>GuardDuty</strong> is agentless threat detection. It analyses CloudTrail management " +
      "events, VPC Flow Logs and DNS logs that AWS already produces, so nothing is installed on the " +
      "instances, and it can be enabled across an entire organization from a delegated administrator " +
      "account with findings centralised automatically.",
    notes: [
      { letter: "A", text: "Inspector finds software vulnerabilities and CVEs — unpatched packages — rather than active compromise, and its EC2 scanning relies on the SSM agent." },
      { letter: "B", text: "Config evaluates resource configuration against rules. It would tell you a security group is too open; it would not tell you an instance is talking to a command-and-control server." },
      { letter: "C", text: "Macie discovers sensitive data such as PII in S3 buckets. It has nothing to do with instance compromise or API anomalies." }
    ],
    source: '<a href="https://docs.aws.amazon.com/guardduty/latest/ug/what-is-guardduty.html" target="_blank" rel="noopener">Amazon GuardDuty</a>'
  },

  {
    id: 9,
    domain: "Design Secure Architectures",
    skills: ["Cognito", "Application authentication"],
    question:
      "A consumer mobile application expects several million users who will sign in with email, Google " +
      "or Apple. After signing in, the app must upload photographs directly to a user-specific prefix " +
      "in an S3 bucket. What is the appropriate design?",
    options: [
      "Create an IAM user for each application user and distribute access keys through the app",
      "Use a Cognito user pool for sign-in and a Cognito identity pool to obtain scoped temporary AWS credentials",
      "Use AWS IAM Identity Center with an external identity provider and assign each user a permission set",
      "Have the application authenticate against a database and share one IAM access key across all users"
    ],
    answer: 1,
    explanation:
      "A <strong>Cognito user pool</strong> handles the sign-up and sign-in, including federation with " +
      "Google and Apple, and issues a token. A <strong>Cognito identity pool</strong> exchanges that " +
      "token for temporary AWS credentials from STS, scoped by an IAM role whose policy can use " +
      "<code>${cognito-identity.amazonaws.com:sub}</code> as a variable in the S3 key prefix — so each " +
      "user can only write to their own folder.",
    notes: [
      { letter: "A", text: "IAM has a hard limit of 5,000 users per account and was never intended for application end users. Distributing long-lived access keys to mobile devices is also a serious exposure." },
      { letter: "C", text: "IAM Identity Center is for workforce access to AWS accounts, not for millions of consumer application users." },
      { letter: "D", text: "A shared access key embedded in a mobile app can be extracted, and it gives every user the same permissions — the per-user prefix requirement cannot be met." }
    ],
    source: '<a href="https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-identity.html" target="_blank" rel="noopener">Cognito identity pools</a>'
  },

  {
    id: 10,
    domain: "Design Secure Architectures",
    skills: ["KMS", "Key management"],
    question:
      "A regulated workload stores data in Amazon EBS volumes. The security team must be able to audit " +
      "every use of the encryption key, control which principals may use it, and revoke access to all " +
      "encrypted data immediately if a breach is suspected. Which key configuration meets this?",
    options: [
      "An AWS owned key, because AWS manages rotation and access on the customer's behalf",
      "The AWS managed key aws/ebs, because it is free and rotates annually",
      "A customer managed KMS key with a key policy restricting principals, monitored through CloudTrail",
      "A data key generated by the application and stored alongside the encrypted volume metadata"
    ],
    answer: 2,
    explanation:
      "Only a <strong>customer managed key</strong> gives all three capabilities. You author the key " +
      "policy, so you control which principals may call <code>Decrypt</code>; every call is logged to " +
      "CloudTrail, so usage is auditable; and disabling or scheduling deletion of the key makes all data " +
      "encrypted under it immediately unreadable, which is the standard \"revoke access to the data\" " +
      "answer.",
    notes: [
      { letter: "A", text: "AWS owned keys are invisible to the customer: no key policy, no CloudTrail record of use, and no way to disable them." },
      { letter: "B", text: "An AWS managed key's key policy cannot be edited, so access cannot be restricted, and it cannot be disabled to revoke access." },
      { letter: "D", text: "Storing a plaintext data key next to the data it protects defeats the purpose, and hand-rolled key management is exactly what KMS exists to replace." }
    ],
    source: '<a href="https://docs.aws.amazon.com/kms/latest/developerguide/concepts.html#kms_keys" target="_blank" rel="noopener">AWS KMS keys</a>'
  },

  {
    id: 11,
    domain: "Design Secure Architectures",
    skills: ["Cross-account access", "STS"],
    question:
      "A partner company must be allowed to read objects from a bucket in your account using its own " +
      "AWS credentials. The access must be temporary, auditable, and must not require you to create any " +
      "credentials for the partner. What should you configure?",
    options: [
      "Create an IAM user in your account for the partner and email them the access key",
      "Make the bucket public and give the partner the object URLs",
      "Generate presigned URLs for every object and refresh them with a scheduled Lambda function",
      "Enable S3 Cross-Region Replication into a bucket the partner owns",
      "Create an IAM role with a trust policy naming the partner's account and an external ID, which they assume with sts:AssumeRole"
    ],
    answer: 4,
    explanation:
      "A <strong>cross-account IAM role</strong> is the standard pattern. The trust policy names the " +
      "partner's account as principal, they call <code>sts:AssumeRole</code> using their own " +
      "credentials, and STS returns short-lived credentials scoped to the role's permissions. Every " +
      "assumption is recorded in CloudTrail. Adding an <strong>external ID</strong> to the trust policy " +
      "protects against the confused-deputy problem when the other party is a third party acting for " +
      "several customers.",
    notes: [
      { letter: "A", text: "This creates a long-lived credential in your account that you must then manage and rotate, which is precisely what the requirement rules out." },
      { letter: "B", text: "Making a bucket public exposes it to everyone, not to one partner, and provides no audit trail of who read what." },
      { letter: "C", text: "Presigned URLs work for a handful of objects but do not scale to a whole bucket, and the refresh pipeline is unnecessary operational overhead." },
      { letter: "D", text: "Replication copies your data into their account permanently. That is a data transfer, not temporary read access, and you lose all control once it lands." }
    ],
    source: '<a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/tutorial_cross-account-with-roles.html" target="_blank" rel="noopener">Cross-account access with roles</a>'
  },

  {
    id: 12,
    domain: "Design Secure Architectures",
    skills: ["WAF", "Edge protection"],
    question:
      "A public web application behind an Application Load Balancer is being hit by SQL injection " +
      "attempts and by a script making thousands of requests a minute from a small set of addresses. " +
      "The team wants to block both at the application layer with managed rules where possible.",
    options: [
      "Deploy AWS WAF on the load balancer with the SQL database managed rule group and a rate-based rule",
      "Add deny rules for the source addresses to the load balancer's security group",
      "Enable AWS Shield Advanced and rely on its automatic layer 7 mitigation",
      "Place a Network Load Balancer in front of the ALB and attach AWS WAF to it"
    ],
    answer: 0,
    explanation:
      "<strong>AWS WAF</strong> attaches directly to an Application Load Balancer and addresses both " +
      "problems: the AWS managed <em>SQL database</em> rule group blocks injection patterns without " +
      "writing rules by hand, and a <strong>rate-based rule</strong> blocks any source IP exceeding a " +
      "request threshold in a five-minute window.",
    notes: [
      { letter: "B", text: "Security groups are allow-only — they cannot express a deny rule at all. Blocking specific addresses at the network layer would need a NACL, and that still does nothing about SQL injection." },
      { letter: "C", text: "Shield Advanced protects against DDoS and includes WAF at no extra cost, but it does not by itself apply SQL injection rules, and it is a costly answer to a problem WAF solves directly." },
      { letter: "D", text: "WAF cannot be attached to a Network Load Balancer — it is a layer 7 service and the NLB operates at layer 4." }
    ],
    source: '<a href="https://docs.aws.amazon.com/waf/latest/developerguide/waf-rule-statement-type-rate-based.html" target="_blank" rel="noopener">Rate-based rules in AWS WAF</a>'
  },

  {
    id: 13,
    domain: "Design Secure Architectures",
    skills: ["Bastion alternatives", "Session Manager"],
    question:
      "Administrators need shell access to EC2 instances in private subnets for troubleshooting. The " +
      "security team will not approve a bastion host, any inbound port, or SSH key distribution, and " +
      "requires that every session be recorded. What should the architect propose?",
    options: [
      "A bastion host in a public subnet with its security group restricted to the office IP range",
      "EC2 Instance Connect over the instances' public IP addresses",
      "A Site-to-Site VPN into the VPC, with SSH keys distributed through Secrets Manager",
      "AWS Systems Manager Session Manager, with session output logged to Amazon S3 or CloudWatch Logs"
    ],
    answer: 3,
    explanation:
      "<strong>Session Manager</strong> works through the SSM agent making an <em>outbound</em> " +
      "connection, so no inbound port is opened, no bastion is needed and no SSH keys exist. Access is " +
      "controlled entirely by IAM, and session activity can be streamed to S3 or CloudWatch Logs, which " +
      "satisfies the recording requirement. Instances in private subnets reach it through VPC interface " +
      "endpoints, so the traffic never leaves AWS.",
    notes: [
      { letter: "A", text: "A bastion is explicitly ruled out, and it still requires an inbound port and key management." },
      { letter: "B", text: "EC2 Instance Connect still opens inbound port 22, and the instances have no public IP addresses to reach." },
      { letter: "C", text: "A VPN gives network reachability but still requires an inbound SSH port on the instances and keys to distribute, and it records nothing." }
    ],
    source: '<a href="https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager.html" target="_blank" rel="noopener">AWS Systems Manager Session Manager</a>'
  },

  {
    id: 14,
    domain: "Design Secure Architectures",
    skills: ["S3 Object Lock", "Compliance"],
    question:
      "A financial services company must retain transaction records for seven years in a form that " +
      "nobody — including the account root user — can delete or alter before the retention period " +
      "expires. Which configuration meets the requirement?",
    options: [
      "S3 versioning with MFA Delete enabled on the bucket",
      "S3 Object Lock in compliance mode with a seven-year retention period, on a versioning-enabled bucket",
      "S3 Object Lock in governance mode with a seven-year retention period",
      "A lifecycle policy transitioning objects to S3 Glacier Deep Archive with a seven-year expiry"
    ],
    answer: 1,
    explanation:
      "<strong>Object Lock in compliance mode</strong> is the only configuration that no principal can " +
      "override — not an administrator, not the root user, not AWS. The object version cannot be deleted " +
      "or overwritten until the retention date passes. Object Lock requires <strong>versioning</strong> " +
      "to be enabled on the bucket, which is why that detail appears in the correct option.",
    notes: [
      { letter: "A", text: "MFA Delete raises the bar for deletion but does not remove the ability — the root user with an MFA device can still delete versions." },
      { letter: "C", text: "Governance mode is deliberately overridable by a principal holding s3:BypassGovernanceRetention. That is useful for internal policy but fails a regulator's \"nobody can delete it\" test." },
      { letter: "D", text: "Glacier Deep Archive is a storage class, not a retention control. A lifecycle expiry actually schedules deletion, and nothing prevents an earlier manual delete." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock-overview.html" target="_blank" rel="noopener">S3 Object Lock</a>'
  },

  {
    id: 15,
    domain: "Design Secure Architectures",
    skills: ["Auditing", "Compliance monitoring"],
    question:
      "An organization must be able to answer two questions after any incident: which principal made a " +
      "given API call, and whether a resource's configuration ever drifted from the approved baseline. " +
      "Which two services should be enabled? (Choose TWO.)",
    options: [
      "AWS CloudTrail, with an organization trail delivering to a central S3 bucket",
      "Amazon CloudWatch Logs Insights across all application log groups",
      "AWS Config, with rules recording configuration history and compliance",
      "VPC Flow Logs on every subnet in every VPC",
      "AWS Trusted Advisor with the full set of checks enabled"
    ],
    answer: [0, 2],
    explanation:
      "<strong>CloudTrail</strong> answers \"who did what\": it records the identity, time, source " +
      "address and parameters of every API call, and an organization trail collects them from every " +
      "account into one bucket. <strong>AWS Config</strong> answers \"what did it look like and when did " +
      "it change\": it records a configuration timeline for each resource and evaluates it against rules. " +
      "The pairing of these two is one of the most frequently tested distinctions on the exam.",
    notes: [
      { letter: "B", text: "Logs Insights queries application logs. It has no visibility of AWS control-plane activity or resource configuration." },
      { letter: "D", text: "Flow Logs record packet metadata — source, destination, port, accept or reject. Useful for network forensics, but they cannot name the principal behind an API call." },
      { letter: "E", text: "Trusted Advisor gives best-practice recommendations against current state. It keeps no history and records no API activity." }
    ],
    source: '<a href="https://docs.aws.amazon.com/config/latest/developerguide/WhatIsConfig.html" target="_blank" rel="noopener">What is AWS Config</a>'
  },

  {
    id: 16,
    domain: "Design Secure Architectures",
    skills: ["ACM", "TLS"],
    question:
      "A company runs a website on EC2 instances behind an Application Load Balancer, served through " +
      "Amazon CloudFront at www.example.com. Where must the ACM certificate for that domain be requested " +
      "for CloudFront to use it?",
    options: [
      "In the Region where the Application Load Balancer is deployed",
      "In any Region, because ACM certificates are global resources",
      "In the us-east-1 Region",
      "On the EC2 instances, because CloudFront reuses the origin's certificate"
    ],
    answer: 2,
    explanation:
      "A certificate used by a CloudFront distribution must be requested or imported in " +
      "<strong>us-east-1 (N. Virginia)</strong>, regardless of where the origin or any other resource " +
      "lives. This is a hard rule and appears on the exam as a question in its own right. A certificate " +
      "for the ALB itself must separately exist in the ALB's own Region.",
    notes: [
      { letter: "A", text: "That is where the ALB's certificate must live, but CloudFront will not find a certificate there — it only looks in us-east-1." },
      { letter: "B", text: "ACM certificates are regional resources. Only the CloudFront requirement makes one of those Regions special." },
      { letter: "D", text: "CloudFront terminates TLS with its own certificate for the viewer-facing domain; the origin's certificate secures a separate hop." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/cnames-and-https-requirements.html" target="_blank" rel="noopener">CloudFront certificate requirements</a>'
  },

  {
    id: 17,
    domain: "Design Secure Architectures",
    skills: ["Network segmentation", "Security groups"],
    question:
      "A three-tier application runs on EC2. The requirement is that only the load balancer may reach " +
      "the web tier, only the web tier may reach the application tier, and only the application tier may " +
      "reach the database. Instances are replaced frequently by Auto Scaling. What is the cleanest way " +
      "to express this?",
    options: [
      "Give each tier a security group whose inbound rule references the security group of the tier above it",
      "Assign static private IP addresses to every instance and reference them in security group rules",
      "Place each tier in its own subnet and write network ACL rules for the subnet CIDRs",
      "Use a single security group for all tiers and rely on host-based firewalls for separation"
    ],
    answer: 0,
    explanation:
      "A security group rule can name <strong>another security group</strong> as its source. The web " +
      "tier's group allows traffic from the load balancer's group, the app tier's allows traffic from " +
      "the web tier's, and the database's allows traffic from the app tier's. No IP addresses appear " +
      "anywhere, so the rules remain correct as Auto Scaling replaces instances.",
    notes: [
      { letter: "B", text: "Static IPs defeat the point of an Auto Scaling group and would need editing every time an instance is replaced." },
      { letter: "C", text: "Subnet CIDRs work at a coarse level but NACLs are stateless and subnet-wide, so they need ephemeral-port rules and cannot distinguish two tiers sharing a subnet. This is a supplement to security groups, not a replacement." },
      { letter: "D", text: "One shared group means every tier can reach every other tier, and host firewalls put security in the guest OS where the platform cannot enforce it." }
    ],
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/userguide/security-group-rules.html" target="_blank" rel="noopener">Security group rules</a>'
  },

  {
    id: 18,
    domain: "Design Secure Architectures",
    skills: ["Data classification", "Macie"],
    question:
      "Before a compliance audit, a company must find out whether any of its 900 S3 buckets contain " +
      "personally identifiable information, and be alerted if new PII is uploaded. Which service should " +
      "be used?",
    options: [
      "Amazon GuardDuty with S3 protection enabled",
      "AWS Config with a rule checking bucket encryption and public access",
      "Amazon Inspector scanning the objects in each bucket",
      "Amazon Macie with automated sensitive data discovery"
    ],
    answer: 3,
    explanation:
      "<strong>Amazon Macie</strong> uses machine learning and pattern matching to discover sensitive " +
      "data — names, addresses, card numbers, credentials — in S3, produces findings per bucket and " +
      "object, and can run continuously so new uploads are evaluated as they arrive.",
    notes: [
      { letter: "A", text: "GuardDuty S3 protection detects suspicious access patterns and API activity against buckets. It does not inspect object contents for sensitive data." },
      { letter: "B", text: "Config evaluates the bucket's configuration — encryption, public access, logging. It never looks inside the objects." },
      { letter: "C", text: "Inspector scans compute workloads and container images for software vulnerabilities, not S3 objects for data classification." }
    ],
    source: '<a href="https://docs.aws.amazon.com/macie/latest/user/what-is-macie.html" target="_blank" rel="noopener">Amazon Macie</a>'
  },

  {
    id: 19,
    domain: "Design Secure Architectures",
    skills: ["Workforce identity", "IAM Identity Center"],
    question:
      "A company with 3,000 employees in Microsoft Entra ID is adopting AWS with 30 accounts under AWS " +
      "Organizations. Staff must sign in once with their existing corporate credentials and receive " +
      "job-appropriate access in the accounts relevant to them. What should the architect implement?",
    options: [
      "Create IAM users in a central account and a cross-account role in each other account",
      "Configure AWS IAM Identity Center with Entra ID as the identity source, and assign permission sets to groups",
      "Configure an Amazon Cognito user pool federated with Entra ID and grant it console access",
      "Deploy AWS Managed Microsoft AD in each account and establish a trust with the corporate directory"
    ],
    answer: 1,
    explanation:
      "<strong>IAM Identity Center</strong> is purpose-built for this: it federates with an external " +
      "identity provider such as Entra ID over SAML with SCIM provisioning, and maps directory groups " +
      "to <strong>permission sets</strong> that become roles in the assigned member accounts. Employees " +
      "sign in once with corporate credentials and see only the accounts and roles they are entitled to.",
    notes: [
      { letter: "A", text: "3,000 IAM users would need separate credentials, breaking single sign-on, and IAM's 5,000-user account limit makes this a dead end as the company grows." },
      { letter: "C", text: "Cognito is for application end users. It is not the workforce access mechanism for the AWS console across many accounts." },
      { letter: "D", text: "Managed Microsoft AD is for workloads that need a real directory — domain-joined instances, LDAP applications — not for federating human console access." }
    ],
    source: '<a href="https://docs.aws.amazon.com/singlesignon/latest/userguide/what-is.html" target="_blank" rel="noopener">AWS IAM Identity Center</a>'
  },

  {
    id: 20,
    domain: "Design Secure Architectures",
    skills: ["PrivateLink", "Service exposure"],
    question:
      "A SaaS provider must expose an internal API to dozens of customer VPCs, some of which use " +
      "overlapping CIDR ranges. Traffic must not traverse the internet, and the provider does not want " +
      "to manage routing into customer networks. What should be used?",
    options: [
      "VPC peering between the provider's VPC and each customer VPC",
      "A Transit Gateway shared with each customer through AWS Resource Access Manager",
      "AWS PrivateLink, publishing the API behind a Network Load Balancer as an endpoint service",
      "A Site-to-Site VPN from the provider's VPC to each customer VPC"
    ],
    answer: 2,
    explanation:
      "<strong>AWS PrivateLink</strong> exposes one service rather than joining two networks. The " +
      "provider puts the API behind a Network Load Balancer and publishes it as an endpoint service; " +
      "each consumer creates an interface endpoint in their own VPC. Because nothing is routed between " +
      "the networks, <strong>overlapping CIDRs are irrelevant</strong>, and the traffic stays on the AWS " +
      "network throughout.",
    notes: [
      { letter: "A", text: "VPC peering fails outright on overlapping CIDRs, and dozens of peering connections with route table entries on both sides is exactly the routing burden being avoided." },
      { letter: "B", text: "A Transit Gateway joins networks, so overlapping CIDRs remain a problem, and it gives customers far broader reachability than a single API endpoint." },
      { letter: "D", text: "VPNs traverse the internet, require per-customer configuration, and again merge routable networks." }
    ],
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/privatelink/privatelink-share-your-services.html" target="_blank" rel="noopener">Share your services through PrivateLink</a>'
  },

  {
    id: 21,
    domain: "Design Secure Architectures",
    skills: ["Least privilege", "Permissions boundaries"],
    question:
      "A platform team wants developers to be able to create IAM roles for their own applications, but " +
      "must guarantee that any role a developer creates can never have more permissions than a defined " +
      "set. What mechanism enforces this?",
    options: [
      "An SCP attached to the developers' AWS account denying iam:CreateRole",
      "An IAM group policy granting developers only the permissions in the defined set",
      "AWS Config rules that detect over-permissive roles and delete them",
      "A permissions boundary that developers must attach, enforced by a condition on their iam:CreateRole permission"
    ],
    answer: 3,
    explanation:
      "A <strong>permissions boundary</strong> caps the maximum permissions a principal can have: the " +
      "effective permissions are the intersection of the identity policy and the boundary. By granting " +
      "developers <code>iam:CreateRole</code> only under a condition requiring " +
      "<code>iam:PermissionsBoundary</code> to equal a specific policy ARN, any role they create is " +
      "capped no matter what policy they attach to it. This is the standard delegated-administration " +
      "pattern.",
    notes: [
      { letter: "A", text: "Denying iam:CreateRole prevents the delegation entirely — the requirement is to allow developers to create roles, safely." },
      { letter: "B", text: "Limiting the developers' own permissions does not limit the roles they create; a principal can create a role more powerful than itself unless a boundary or a permissions-passing restriction stops it." },
      { letter: "C", text: "Detection after the fact leaves a window in which the over-permissive role exists, and deleting roles out from under running applications is disruptive." }
    ],
    source: '<a href="https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_boundaries.html" target="_blank" rel="noopener">Permissions boundaries</a>'
  },

  {
    id: 22,
    domain: "Design Secure Architectures",
    skills: ["Encryption", "RDS"],
    question:
      "An existing unencrypted Amazon RDS for MySQL instance holds production data. Compliance now " +
      "requires encryption at rest with a customer managed KMS key, with as little downtime as possible. " +
      "What should the architect do?",
    options: [
      "Take a snapshot, copy the snapshot specifying the KMS key, restore it to a new instance, and cut over",
      "Enable encryption on the running instance from the RDS console and wait for it to apply",
      "Create an encrypted read replica of the instance and promote it",
      "Modify the DB parameter group to require encryption and reboot the instance"
    ],
    answer: 0,
    explanation:
      "Encryption cannot be turned on for an existing RDS instance. The supported path is " +
      "<strong>snapshot → copy the snapshot with encryption enabled and the KMS key specified → restore " +
      "the encrypted copy as a new instance</strong> → cut the application over. EBS follows the same " +
      "shape, and both appear on the exam.",
    notes: [
      { letter: "B", text: "There is no such option. Encryption at rest is set at creation time and is immutable for the life of the instance." },
      { letter: "C", text: "A read replica of an unencrypted instance cannot be encrypted for most engines — replica encryption must match the source, so this does not achieve the change." },
      { letter: "D", text: "Parameter groups tune engine settings. Storage-level encryption is not an engine parameter." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Overview.Encryption.html" target="_blank" rel="noopener">Encrypting Amazon RDS resources</a>'
  },

  {
    id: 23,
    domain: "Design Secure Architectures",
    skills: ["Bucket exposure", "Preventive controls"],
    question:
      "After an incident in which a bucket was accidentally made public, a company wants a control that " +
      "makes it impossible for any bucket in an account to be exposed publicly, regardless of what a " +
      "bucket policy or ACL says. What should be configured?",
    options: [
      "A bucket policy on each bucket denying s3:GetObject to the * principal",
      "S3 Block Public Access enabled at the account level",
      "Default encryption with SSE-KMS on every bucket",
      "An AWS Config rule that flags publicly readable buckets"
    ],
    answer: 1,
    explanation:
      "<strong>S3 Block Public Access at the account level</strong> overrides every bucket policy and " +
      "ACL in the account. Even a policy that explicitly grants public access is ignored while it is " +
      "enabled, which makes it a genuinely preventive control rather than a convention someone can " +
      "forget or override.",
    notes: [
      { letter: "A", text: "A per-bucket policy must be applied to every bucket, including ones created tomorrow, and can be edited or removed by anyone with the permission to change it." },
      { letter: "C", text: "Encryption at rest is transparent to an authorised request. A public bucket with default encryption is still a public bucket." },
      { letter: "D", text: "Config detects, it does not prevent — the bucket is exposed during the window between creation and remediation." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-block-public-access.html" target="_blank" rel="noopener">S3 Block Public Access</a>'
  },

  {
    id: 24,
    domain: "Design Secure Architectures",
    skills: ["Lambda", "Least privilege"],
    question:
      "A Lambda function must read from an S3 bucket and write to a DynamoDB table. It must also be " +
      "invokable only by a specific API Gateway REST API. Which combination of configuration is correct?",
    options: [
      "Put all permissions in the function's resource-based policy, including S3 and DynamoDB access",
      "Put all permissions in the execution role, including a statement allowing API Gateway to invoke it",
      "Grant the S3 and DynamoDB permissions in the execution role, and allow API Gateway to invoke through a resource-based policy on the function",
      "Grant the S3 and DynamoDB permissions in the execution role, and restrict invocation with a security group on the function"
    ],
    answer: 2,
    explanation:
      "The two directions are governed by different policies. The <strong>execution role</strong> is what " +
      "the function may do — so S3 and DynamoDB permissions belong there. The function's " +
      "<strong>resource-based policy</strong> is who may invoke the function — so the statement allowing " +
      "the API Gateway API (scoped with a <code>SourceArn</code>) belongs there. Keeping the two straight " +
      "is a recurring exam theme.",
    notes: [
      { letter: "A", text: "A resource policy on the function cannot grant the function permission to call other services; it only governs invocation of the function." },
      { letter: "B", text: "An execution role cannot authorise another service to invoke the function — invocation permission is granted on the function as a resource." },
      { letter: "D", text: "Security groups control network reachability for a VPC-attached function. They have no bearing on who may invoke the Lambda API." }
    ],
    source: '<a href="https://docs.aws.amazon.com/lambda/latest/dg/access-control-resource-based.html" target="_blank" rel="noopener">Lambda resource-based policies</a>'
  },

  /* ══════════════════  Design Resilient Architectures  ══════════════════ */

  {
    id: 25,
    domain: "Design Resilient Architectures",
    skills: ["RDS Multi-AZ", "Read replicas"],
    question:
      "A production Amazon RDS for PostgreSQL database must survive the failure of an Availability Zone " +
      "with automatic failover and no administrative action. Separately, a nightly reporting job is " +
      "slowing down transactional queries. What should the architect configure?",
    options: [
      "A cross-Region read replica, with the reporting job pointed at it",
      "A Multi-AZ deployment for failover, and a read replica for the reporting job",
      "Two read replicas in different Availability Zones, with failover handled by Route 53 health checks",
      "A Multi-AZ deployment, with the reporting job pointed at the standby instance"
    ],
    answer: 1,
    explanation:
      "These are two different problems with two different answers, and the question is testing whether " +
      "you separate them. <strong>Multi-AZ</strong> maintains a synchronous standby in another AZ and " +
      "fails over automatically by switching the DNS endpoint — that is the availability requirement. A " +
      "<strong>read replica</strong> is asynchronous and readable, so the reporting job can hit it " +
      "without touching the primary — that is the performance requirement.",
    notes: [
      { letter: "A", text: "A cross-Region replica addresses the reporting load but provides no automatic failover, and promotion is a manual operation." },
      { letter: "C", text: "Read replicas are not automatic failover targets — they must be promoted manually, and Route 53 will not do that for you." },
      { letter: "D", text: "The Multi-AZ standby in a classic single-standby deployment serves no traffic at all and cannot be queried. Only the newer Multi-AZ DB cluster deployment has readable standbys." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html" target="_blank" rel="noopener">Multi-AZ deployments</a>'
  },

  {
    id: 26,
    domain: "Design Resilient Architectures",
    skills: ["SQS", "Visibility timeout"],
    question:
      "Worker instances read from an Amazon SQS standard queue. Each job takes about 4 minutes. " +
      "Operators report that some jobs are being processed twice by different workers. What is the most " +
      "likely cause and the correct fix?",
    options: [
      "The queue is a FIFO queue and needs a deduplication ID on each message",
      "Long polling is disabled, so messages are returned to multiple consumers",
      "The dead-letter queue redrive policy is returning messages to the main queue",
      "The visibility timeout is shorter than the processing time, so the message reappears before the first worker finishes"
    ],
    answer: 3,
    explanation:
      "The default <strong>visibility timeout is 30 seconds</strong>. A job taking four minutes leaves " +
      "the message hidden for only the first thirty seconds of that, after which SQS makes it visible " +
      "again and another worker picks it up. The fix is to raise the visibility timeout above the " +
      "expected processing time, or to extend it during processing with " +
      "<code>ChangeMessageVisibility</code>.",
    notes: [
      { letter: "A", text: "The scenario says standard queue. FIFO deduplication addresses duplicate <em>sends</em>, not duplicate <em>receives</em> caused by a timeout." },
      { letter: "B", text: "Long polling controls how long a ReceiveMessage call waits for a message. It affects empty responses and cost, never how many consumers see a message." },
      { letter: "C", text: "A redrive policy moves repeatedly failed messages <em>to</em> a dead-letter queue. Redriving back is a deliberate manual operation." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html" target="_blank" rel="noopener">SQS visibility timeout</a>'
  },

  {
    id: 27,
    domain: "Design Resilient Architectures",
    skills: ["Statelessness", "Session management"],
    question:
      "A web application stores user session data in memory on each EC2 instance. When the Auto Scaling " +
      "group scales in, affected users are logged out. The team wants sessions to survive instance " +
      "replacement with minimal latency impact.",
    options: [
      "Store session data in Amazon ElastiCache for Redis and have all instances read and write it there",
      "Enable sticky sessions on the Application Load Balancer",
      "Increase the Auto Scaling group's minimum capacity so instances are never terminated",
      "Write session data to an Amazon EBS volume attached to each instance"
    ],
    answer: 0,
    explanation:
      "The architectural fix is to make the instances <strong>stateless</strong> by moving session data " +
      "to an external store. <strong>ElastiCache for Redis</strong> is the canonical choice: " +
      "sub-millisecond reads, replication and Multi-AZ failover, and TTL support that expires sessions " +
      "naturally. Any instance can then serve any user, and scaling in loses nothing. DynamoDB with TTL " +
      "is the other accepted answer to this pattern.",
    notes: [
      { letter: "B", text: "Sticky sessions pin a user to one instance, which makes the problem worse: when that instance is terminated the session is still lost, and load distributes unevenly in the meantime." },
      { letter: "C", text: "This prevents scale-in but not instance failure or deployment, and it abandons elasticity to work around a design flaw." },
      { letter: "D", text: "An EBS volume is attached to a single instance and dies with it in a scale-in event, so the session is no more durable than memory." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/elasticache-use-cases.html" target="_blank" rel="noopener">ElastiCache use cases</a>'
  },

  {
    id: 28,
    domain: "Design Resilient Architectures",
    skills: ["Disaster recovery", "RTO and RPO"],
    question:
      "A company requires an RTO of 10 minutes and an RPO of 1 minute for a regional outage of its " +
      "relational workload, but does not want to pay for a full duplicate of production running all the " +
      "time. Which disaster recovery strategy fits?",
    options: [
      "Backup and restore, with automated snapshots copied to the second Region every hour",
      "Pilot light, with data replicated and application servers stopped until needed",
      "Warm standby, with a scaled-down but running copy of the stack in the second Region",
      "Multi-site active/active, with both Regions serving production traffic"
    ],
    answer: 2,
    explanation:
      "A <strong>warm standby</strong> keeps a working but under-sized copy of the whole stack running " +
      "in the second Region with data replicating continuously. Because the application tier is already " +
      "up, recovery is a matter of scaling out and redirecting traffic — minutes, not hours — while the " +
      "cost is a fraction of full duplicate capacity. Continuous replication delivers the one-minute RPO.",
    notes: [
      { letter: "A", text: "Hourly snapshots give an RPO of up to an hour, and restoring a database plus launching infrastructure takes far longer than ten minutes." },
      { letter: "B", text: "A pilot light replicates data but the application servers are off, so recovery requires launching and configuring them — usually tens of minutes to hours, which misses a 10-minute RTO." },
      { letter: "D", text: "Active/active meets the objectives comfortably but is the most expensive option, and the question explicitly rules out paying for a full duplicate." }
    ],
    source: '<a href="https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html" target="_blank" rel="noopener">Disaster recovery options in the cloud</a>'
  },

  {
    id: 29,
    domain: "Design Resilient Architectures",
    skills: ["Auto Scaling", "Health checks"],
    question:
      "An Auto Scaling group behind an Application Load Balancer keeps serving errors from an instance " +
      "whose application process has crashed. The instance itself passes EC2 status checks and is never " +
      "replaced. Which two changes address this? (Choose TWO.)",
    options: [
      "Change the Auto Scaling group's health check type to ELB",
      "Increase the Auto Scaling group's desired capacity to absorb the failures",
      "Enable cross-zone load balancing on the load balancer",
      "Configure the target group health check to request an application endpoint that exercises the process",
      "Attach an Elastic IP address to each instance so the load balancer can track it"
    ],
    answer: [0, 3],
    explanation:
      "By default an Auto Scaling group uses <strong>EC2 status checks</strong>, which only report on " +
      "the hypervisor and instance reachability — a crashed application passes them happily. Switching " +
      "the group's health check type to <strong>ELB</strong> makes it act on the load balancer's " +
      "verdict, and a <strong>target group health check that hits a real application endpoint</strong> " +
      "is what produces that verdict. Together they cause the unhealthy instance to be taken out of " +
      "service and replaced.",
    notes: [
      { letter: "B", text: "Adding instances dilutes the errors but never removes the broken one, and the same failure will recur on the new instances." },
      { letter: "C", text: "Cross-zone load balancing evens out distribution across AZs. It does not detect or replace an unhealthy target." },
      { letter: "E", text: "Load balancers register targets by instance ID or IP within the VPC; Elastic IPs are irrelevant to health checking." }
    ],
    source: '<a href="https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-health-checks.html" target="_blank" rel="noopener">Auto Scaling health checks</a>'
  },

  {
    id: 30,
    domain: "Design Resilient Architectures",
    skills: ["SNS", "Fan-out"],
    question:
      "When an order is placed, three independent systems must each process it: billing, fulfilment and " +
      "analytics. Each must be able to fail or fall behind without affecting the others, and no order " +
      "may be lost. What architecture should the solutions architect use?",
    options: [
      "Publish orders to a single SQS queue that all three systems poll",
      "Publish orders to an SNS topic with three SQS queues subscribed, one per system",
      "Write orders to a DynamoDB table and have each system scan it periodically",
      "Invoke the three systems' APIs directly from the order service in sequence"
    ],
    answer: 1,
    explanation:
      "This is the <strong>fan-out</strong> pattern. SNS delivers a copy of each message to every " +
      "subscriber, and giving each consumer its own <strong>SQS queue</strong> means each has an " +
      "independent, durable buffer: a system that is down accumulates a backlog and catches up later, " +
      "with no effect on the other two and no messages lost.",
    notes: [
      { letter: "A", text: "A single queue delivers each message to exactly one consumer, so the three systems would compete for orders and each would see roughly a third of them." },
      { letter: "C", text: "Polling a table by scanning is expensive, adds latency, and provides no delivery guarantees or retry semantics." },
      { letter: "D", text: "Direct synchronous calls couple the order service to all three systems: any one being down fails or blocks the order, which is exactly what the requirement rules out." }
    ],
    source: '<a href="https://docs.aws.amazon.com/sns/latest/dg/sns-common-scenarios.html" target="_blank" rel="noopener">SNS fanout scenario</a>'
  },

  {
    id: 31,
    domain: "Design Resilient Architectures",
    skills: ["Aurora", "Cross-Region DR"],
    question:
      "A relational workload on Amazon Aurora MySQL must be recoverable in a second Region with an RPO " +
      "measured in seconds and an RTO of a few minutes. Which approach best meets this?",
    options: [
      "Copy automated snapshots to the second Region every 15 minutes",
      "Create an Aurora read replica in the same Region and copy its snapshots cross-Region",
      "Use AWS Backup with a cross-Region copy rule running hourly",
      "Configure an Aurora Global Database with a secondary Region cluster"
    ],
    answer: 3,
    explanation:
      "<strong>Aurora Global Database</strong> replicates at the storage layer to secondary Regions with " +
      "typical lag under a second, and a secondary can be promoted in roughly a minute. That is the only " +
      "option here in the right order of magnitude for both the RPO and the RTO.",
    notes: [
      { letter: "A", text: "Snapshot copies every 15 minutes give an RPO of up to 15 minutes, and restoring a cluster from a snapshot takes far longer than a few minutes." },
      { letter: "B", text: "A same-Region replica does not survive a regional outage, and snapshot copying reintroduces the same RPO problem." },
      { letter: "C", text: "Hourly backup copies give an RPO of up to an hour — two orders of magnitude away from the requirement." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-global-database.html" target="_blank" rel="noopener">Amazon Aurora Global Database</a>'
  },

  {
    id: 32,
    domain: "Design Resilient Architectures",
    skills: ["S3 replication", "Versioning"],
    question:
      "A company must keep a copy of all objects in an S3 bucket in a second Region for disaster " +
      "recovery, with a contractual requirement that 99.99% of objects replicate within 15 minutes. " +
      "Existing objects must also be copied. What should be configured?",
    options: [
      "Same-Region Replication with S3 Replication Time Control, plus a lifecycle policy",
      "A scheduled AWS DataSync task copying the bucket to the second Region every 15 minutes",
      "Cross-Region Replication with S3 Replication Time Control enabled, and S3 Batch Replication for existing objects",
      "Cross-Region Replication alone, which replicates all objects automatically"
    ],
    answer: 2,
    explanation:
      "<strong>Cross-Region Replication</strong> handles the second-Region requirement, and " +
      "<strong>S3 Replication Time Control</strong> is the feature that carries the 15-minute SLA with " +
      "replication metrics. Because CRR only applies to objects written <em>after</em> it is enabled, " +
      "<strong>S3 Batch Replication</strong> is what copies the objects that already exist. Both source " +
      "and destination buckets need versioning enabled.",
    notes: [
      { letter: "A", text: "Same-Region Replication keeps the copy in the same Region, which does nothing for a regional disaster." },
      { letter: "B", text: "A scheduled DataSync task is a batch operation with a 15-minute window at best and no per-object SLA, and it is far more operational overhead than native replication." },
      { letter: "D", text: "Correct as far as it goes, but it misses both specifics: without RTC there is no 15-minute SLA, and without Batch Replication the existing objects are never copied." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/replication-time-control.html" target="_blank" rel="noopener">S3 Replication Time Control</a>'
  },

  {
    id: 33,
    domain: "Design Resilient Architectures",
    skills: ["Route 53", "Failover"],
    question:
      "A company runs its application in eu-west-1 with a standby stack in eu-central-1. It wants " +
      "traffic sent to the primary Region normally, and automatically to the standby if the primary " +
      "becomes unhealthy. Which Route 53 configuration is correct?",
    options: [
      "Failover routing with a health check on the primary endpoint, and the secondary record as the failover target",
      "Latency-based routing between the two Regions",
      "Weighted routing with 100% weight on the primary and 0% on the secondary",
      "Geolocation routing sending European users to eu-west-1 and everyone else to eu-central-1"
    ],
    answer: 0,
    explanation:
      "<strong>Failover routing</strong> is exactly this pattern: a primary record with an associated " +
      "health check and a secondary record. While the health check passes, Route 53 returns the primary; " +
      "when it fails, it returns the secondary. This is the standard active/passive DNS DR design.",
    notes: [
      { letter: "B", text: "Latency routing sends each user to whichever Region is fastest for them, so the standby would receive production traffic in normal operation." },
      { letter: "C", text: "A 0% weight means the record is never returned, but weighted routing has no concept of promoting it when the other fails — without health checks nothing changes on an outage." },
      { letter: "D", text: "Geolocation routes on where the user is, which has nothing to do with which Region is healthy." }
    ],
    source: '<a href="https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy-failover.html" target="_blank" rel="noopener">Failover routing</a>'
  },

  {
    id: 34,
    domain: "Design Resilient Architectures",
    skills: ["EFS", "Shared storage"],
    question:
      "A content management application runs on a fleet of Linux EC2 instances behind a load balancer. " +
      "All instances must read and write the same uploaded files, and the storage must remain available " +
      "if an Availability Zone fails. What should the architect use?",
    options: [
      "An EBS io2 volume with Multi-Attach enabled, shared by all instances",
      "Amazon EFS with a regional storage class, mounted by every instance",
      "An S3 bucket mounted on each instance with a third-party FUSE driver",
      "Instance store volumes synchronised between instances with a cron job"
    ],
    answer: 1,
    explanation:
      "<strong>Amazon EFS</strong> is a managed NFS filesystem that many instances mount concurrently, " +
      "with the regional storage classes replicating data across multiple Availability Zones. It grows " +
      "and shrinks automatically and survives the loss of an AZ — the standard answer to \"shared files " +
      "across a Linux fleet\".",
    notes: [
      { letter: "A", text: "Multi-Attach allows several instances to attach one volume, but the volume still lives in a single AZ and the filesystem must be cluster-aware — a normal filesystem would corrupt." },
      { letter: "C", text: "A FUSE mount over S3 gives object semantics dressed as files: no locking, poor performance on partial writes, and it is not a supported design for a read-write shared filesystem." },
      { letter: "D", text: "Instance store is ephemeral and lost on stop or termination, and periodic synchronisation guarantees conflicts and data loss." }
    ],
    source: '<a href="https://docs.aws.amazon.com/efs/latest/ug/whatisefs.html" target="_blank" rel="noopener">Amazon EFS</a>'
  },

  {
    id: 35,
    domain: "Design Resilient Architectures",
    skills: ["Decoupling", "Video processing"],
    question:
      "A video platform accepts uploads that must be transcoded. During peak periods the transcoding " +
      "fleet cannot keep up and uploads are being rejected. The team wants uploads always to succeed and " +
      "transcoding to catch up afterwards, with the fleet sized to the backlog.",
    options: [
      "Increase the size of every transcoding instance so it can handle peak load",
      "Add an Application Load Balancer in front of the transcoding fleet",
      "Have the upload service call the transcoding service synchronously with a longer timeout",
      "Move transcoding to Lambda functions invoked directly by the upload service",
      "Write uploads to S3 and a job message to an SQS queue, with the transcoding fleet in an Auto Scaling group tracking queue depth"
    ],
    answer: 4,
    explanation:
      "Putting an <strong>SQS queue</strong> between the upload path and the transcoding fleet decouples " +
      "them: uploads always succeed because writing a message is fast and always available, and the " +
      "backlog absorbs the peak. Scaling the consumer Auto Scaling group on " +
      "<code>ApproximateNumberOfMessagesVisible</code> — or backlog per instance — sizes the fleet to " +
      "the actual work waiting. This is the canonical loosely coupled worker architecture.",
    notes: [
      { letter: "A", text: "Sizing for peak means paying for peak capacity permanently and still failing when the peak is exceeded. It fixes nothing structurally." },
      { letter: "B", text: "A load balancer distributes requests but does not buffer them — when every target is saturated, requests still fail." },
      { letter: "C", text: "A longer timeout holds the upload connection open while the backlog grows, making the user experience worse and keeping the tight coupling." },
      { letter: "D", text: "Transcoding routinely exceeds Lambda's 15-minute limit, and direct invocation keeps the upload path coupled to processing capacity." }
    ],
    source: '<a href="https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-using-sqs-queue.html" target="_blank" rel="noopener">Scaling based on an SQS queue</a>'
  },

  {
    id: 36,
    domain: "Design Resilient Architectures",
    skills: ["EventBridge", "Scheduling"],
    question:
      "A nightly reconciliation job currently runs from a cron entry on a single EC2 instance. When that " +
      "instance is unhealthy the job silently does not run. The team wants the schedule to be managed " +
      "and the job to run with no server to maintain.",
    options: [
      "Move the cron entry to two instances so one always runs it",
      "Use an Auto Scaling group with a scheduled action that launches an instance running the job at boot",
      "Create an Amazon EventBridge schedule that invokes an AWS Lambda function on the required cadence",
      "Put the job in an SQS delay queue with a 24-hour delay that re-enqueues itself"
    ],
    answer: 2,
    explanation:
      "<strong>EventBridge Scheduler</strong> is the managed replacement for cron: it invokes a target — " +
      "here a Lambda function — on a cron or rate expression, with retries and a dead-letter queue for " +
      "failures, and no infrastructure to keep healthy. Where the job exceeds 15 minutes the same " +
      "schedule can start an ECS Fargate task or a Step Functions execution instead.",
    notes: [
      { letter: "A", text: "Two crontabs means the job runs twice, which for a reconciliation job is worse than not running at all — and both instances still need maintaining." },
      { letter: "B", text: "This works but reintroduces an instance to patch and an AMI to maintain, which is more operational overhead than the requirement wants." },
      { letter: "D", text: "SQS delay queues cap at 15 minutes, so a 24-hour delay is not possible, and self-re-enqueueing drifts and fails silently." }
    ],
    source: '<a href="https://docs.aws.amazon.com/scheduler/latest/UserGuide/what-is-scheduler.html" target="_blank" rel="noopener">Amazon EventBridge Scheduler</a>'
  },

  {
    id: 37,
    domain: "Design Resilient Architectures",
    skills: ["DynamoDB", "Multi-Region"],
    question:
      "A globally distributed application needs a key-value data store where users in North America, " +
      "Europe and Asia can all read and write with low latency, and the data converges across Regions " +
      "automatically. What should the architect use?",
    options: [
      "A DynamoDB table in one Region with DAX clusters in the other Regions",
      "An Aurora Global Database with write forwarding from the secondary Regions",
      "A DynamoDB table in each Region synchronised by a nightly AWS Glue job",
      "A DynamoDB global table replicated to all three Regions"
    ],
    answer: 3,
    explanation:
      "<strong>DynamoDB global tables</strong> provide multi-Region, multi-active replication: each " +
      "Region has a full replica that accepts both reads and writes, and DynamoDB propagates changes " +
      "between them automatically, resolving conflicts last-writer-wins. That is precisely the " +
      "requirement described.",
    notes: [
      { letter: "A", text: "DAX is a read cache and is regional; writes would still cross the ocean to the single table's Region, so write latency is unimproved." },
      { letter: "B", text: "Aurora is relational rather than key-value, and while write forwarding exists, writes are still executed in the primary Region — the latency remains." },
      { letter: "C", text: "Nightly synchronisation of independently written tables produces divergent data and conflicts, and is nowhere near the consistency the scenario needs." }
    ],
    source: '<a href="https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GlobalTables.html" target="_blank" rel="noopener">DynamoDB global tables</a>'
  },

  {
    id: 38,
    domain: "Design Resilient Architectures",
    skills: ["Step Functions", "Orchestration"],
    question:
      "A loan approval process runs seven steps across several Lambda functions. Retry logic, error " +
      "handling and the decision about which step comes next are all coded inside the functions, and the " +
      "team cannot tell where a given application is in the process. What should the architect propose?",
    options: [
      "Model the process as an AWS Step Functions state machine with retries, catchers and choice states",
      "Chain the functions with SNS topics between each step",
      "Move all seven steps into a single larger Lambda function",
      "Store the current step in DynamoDB and have each function read it before running"
    ],
    answer: 0,
    explanation:
      "<strong>Step Functions</strong> exists for exactly this: the sequence, retries, error catching, " +
      "branching, waits and parallelism live in the state machine definition rather than in the " +
      "application code, and the execution history shows precisely where any given run is and what it " +
      "did. It is the standard answer whenever orchestration logic is described as scattered.",
    notes: [
      { letter: "B", text: "SNS chaining moves the coupling into topics without giving any central view of progress, and retry and error handling remain hand-written in each function." },
      { letter: "C", text: "One large function risks the 15-minute limit, makes each step impossible to retry independently, and still hides the process state." },
      { letter: "D", text: "A hand-rolled state table is the design Step Functions replaces — it must be kept consistent by the very code whose failures it is meant to survive." }
    ],
    source: '<a href="https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html" target="_blank" rel="noopener">AWS Step Functions</a>'
  },

  {
    id: 39,
    domain: "Design Resilient Architectures",
    skills: ["Backup strategy", "Data protection"],
    question:
      "A team needs protection against a developer accidentally deleting objects in an S3 bucket, and " +
      "must be able to restore any object to its state at any point in the past 90 days. Which two " +
      "measures should be taken? (Choose TWO.)",
    options: [
      "Enable S3 Transfer Acceleration on the bucket",
      "Enable versioning on the bucket",
      "Add a lifecycle rule expiring non-current versions after 90 days",
      "Enable Cross-Region Replication to a bucket in another Region",
      "Enable default encryption with SSE-KMS"
    ],
    answer: [1, 2],
    explanation:
      "<strong>Versioning</strong> is what makes recovery possible: an overwrite creates a new version " +
      "and a delete writes a delete marker, so the previous state is always retrievable. A " +
      "<strong>lifecycle rule expiring non-current versions after 90 days</strong> both satisfies the " +
      "90-day window and prevents the bucket's storage cost growing without bound — the second half is " +
      "the part teams forget.",
    notes: [
      { letter: "A", text: "Transfer Acceleration speeds long-distance uploads. It has no bearing on recovering deleted objects." },
      { letter: "D", text: "Replication copies the deletion behaviour too and is a disaster-recovery measure, not an undo. It does not let you restore an object to an earlier state." },
      { letter: "E", text: "Encryption protects confidentiality, not against deletion by an authorised principal." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/Versioning.html" target="_blank" rel="noopener">Using versioning in S3 buckets</a>'
  },

  {
    id: 40,
    domain: "Design Resilient Architectures",
    skills: ["NAT gateway", "High availability"],
    question:
      "A VPC spans three Availability Zones with private subnets in each. All private subnets route " +
      "internet-bound traffic through a single NAT gateway in the AZ-A public subnet. What is the " +
      "principal resilience problem, and how should it be fixed?",
    options: [
      "NAT gateways do not scale; add a second one in AZ-A behind a Network Load Balancer",
      "The NAT gateway is a single point of failure; replace it with a NAT instance in an Auto Scaling group",
      "The design is fine, because NAT gateways are automatically replicated across Availability Zones",
      "Losing AZ-A cuts off outbound traffic for all three AZs; deploy a NAT gateway per AZ with each AZ's private subnets routing to its own"
    ],
    answer: 3,
    explanation:
      "A NAT gateway is a <strong>zonal</strong> resource. It is redundant within its AZ, but if that AZ " +
      "fails the gateway goes with it and every private subnet routing through it loses outbound " +
      "connectivity — including the ones in healthy AZs. The standard design is <strong>one NAT gateway " +
      "per AZ</strong>, with each AZ's private route table pointing at the gateway in its own zone. That " +
      "also avoids cross-AZ data transfer charges.",
    notes: [
      { letter: "A", text: "NAT gateways scale automatically to 100 Gbps; throughput is not the issue, and they cannot be placed behind a load balancer." },
      { letter: "B", text: "The single point of failure is correctly identified, but a NAT instance is the legacy, self-managed option — it is less available and more work, not more." },
      { letter: "C", text: "NAT gateways are explicitly zonal and are not replicated across Availability Zones." }
    ],
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html" target="_blank" rel="noopener">NAT gateways</a>'
  },

  {
    id: 41,
    domain: "Design Resilient Architectures",
    skills: ["Global Accelerator", "Failover"],
    question:
      "A multiplayer game uses UDP and runs in three Regions. Players must connect to the nearest " +
      "healthy Region, failover must happen within seconds rather than minutes, and the client software " +
      "hard-codes two IP addresses that cannot be changed. What should the architect use?",
    options: [
      "Amazon CloudFront with the three Regions as origins and origin failover configured",
      "AWS Global Accelerator with endpoint groups in each Region",
      "Route 53 latency-based routing with health checks and a 10-second TTL",
      "A Network Load Balancer in each Region with Elastic IP addresses"
    ],
    answer: 1,
    explanation:
      "<strong>AWS Global Accelerator</strong> provides two <strong>static anycast IP addresses</strong> " +
      "that never change — which is what the hard-coded client needs — carries UDP as well as TCP, puts " +
      "traffic onto the AWS backbone at the nearest edge, and reroutes at the network layer within " +
      "seconds when an endpoint group becomes unhealthy, with no DNS caching involved.",
    notes: [
      { letter: "A", text: "CloudFront is an HTTP/HTTPS content delivery network. It does not carry UDP game traffic." },
      { letter: "C", text: "DNS-based failover is bounded by TTL and by resolvers and clients that ignore it, so seconds is not achievable — and the client's hard-coded IPs mean DNS is not being consulted at all." },
      { letter: "D", text: "This gives static IPs per Region but no global routing or automatic failover between them; the client would have to decide, and it cannot." }
    ],
    source: '<a href="https://docs.aws.amazon.com/global-accelerator/latest/dg/what-is-global-accelerator.html" target="_blank" rel="noopener">AWS Global Accelerator</a>'
  },

  {
    id: 42,
    domain: "Design Resilient Architectures",
    skills: ["Kinesis", "Stream processing"],
    question:
      "An IoT platform ingests 500,000 sensor readings a second. Two separate teams must each process " +
      "the full stream independently, and a team must be able to reprocess the last 48 hours of data " +
      "after fixing a bug. Which service fits?",
    options: [
      "Amazon Kinesis Data Streams with an extended retention period",
      "Amazon SQS standard queues, one per team",
      "Amazon Data Firehose delivering to Amazon S3",
      "Amazon SNS with both teams subscribed to the topic"
    ],
    answer: 0,
    explanation:
      "<strong>Kinesis Data Streams</strong> is an ordered, replayable log. Multiple independent " +
      "consumers can each read the whole stream at their own position, and records remain available for " +
      "<strong>replay</strong> — 24 hours by default, extendable to 365 days — so reprocessing the last " +
      "48 hours after a bug fix is simply a matter of starting from an earlier position.",
    notes: [
      { letter: "B", text: "SQS deletes a message once it is processed and has no replay capability, and two queues would need the producer to write everything twice." },
      { letter: "C", text: "Firehose is a delivery pipeline, not a consumable stream — there is no consumer position to rewind, and it delivers to a destination rather than to two live processors." },
      { letter: "D", text: "SNS fans out but does not retain messages, so nothing can be replayed after the fact." }
    ],
    source: '<a href="https://docs.aws.amazon.com/streams/latest/dev/introduction.html" target="_blank" rel="noopener">Amazon Kinesis Data Streams</a>'
  },

  {
    id: 43,
    domain: "Design Resilient Architectures",
    skills: ["EBS", "Snapshot recovery"],
    question:
      "An EC2 instance in eu-west-1a has a 500 GB gp3 data volume. The team needs to be able to recover " +
      "that data in a different Availability Zone if eu-west-1a becomes unavailable, with the least " +
      "operational overhead.",
    options: [
      "Enable EBS Multi-Attach on the volume and attach it to an instance in another AZ",
      "Create a second gp3 volume in another AZ and synchronise it with a scheduled rsync job",
      "Use Amazon Data Lifecycle Manager to take automated snapshots, and restore a snapshot into another AZ when needed",
      "Change the volume type to io2 so it is replicated across Availability Zones"
    ],
    answer: 2,
    explanation:
      "EBS volumes are <strong>single-AZ</strong>, but <strong>snapshots</strong> are stored in S3 across " +
      "AZs and can be restored into any AZ in the Region. <strong>Amazon Data Lifecycle Manager</strong> " +
      "automates the snapshot schedule and retention, which is the least-operational-overhead part of " +
      "the requirement.",
    notes: [
      { letter: "A", text: "Multi-Attach is limited to instances in the <em>same</em> Availability Zone as the volume, so it does nothing for AZ failure." },
      { letter: "B", text: "A self-managed rsync job is ongoing operational overhead, risks inconsistent copies of a live filesystem, and needs monitoring of its own." },
      { letter: "D", text: "No EBS volume type replicates across Availability Zones. io2 offers higher durability within its AZ, which is a different property." }
    ],
    source: '<a href="https://docs.aws.amazon.com/ebs/latest/userguide/snapshot-lifecycle.html" target="_blank" rel="noopener">Amazon Data Lifecycle Manager</a>'
  },

  {
    id: 44,
    domain: "Design Resilient Architectures",
    skills: ["Multi-AZ design", "Load balancing"],
    question:
      "A web tier runs on six EC2 instances in a single Availability Zone behind an Application Load " +
      "Balancer, with an RDS Single-AZ database. The business requires the application to survive the " +
      "loss of one Availability Zone. Which change set achieves this most directly?",
    options: [
      "Move all six instances to a larger instance type and enable termination protection",
      "Add a second Application Load Balancer in another Availability Zone and use Route 53 weighted routing",
      "Keep the instances where they are and take hourly snapshots of the database",
      "Spread the Auto Scaling group across at least two Availability Zones, enable the load balancer in both, and convert the database to Multi-AZ"
    ],
    answer: 3,
    explanation:
      "Surviving an AZ failure means having capacity and data in a second AZ. Spreading the " +
      "<strong>Auto Scaling group across two or more AZs</strong> and enabling those subnets on the load " +
      "balancer distributes the web tier, and <strong>converting RDS to Multi-AZ</strong> puts a " +
      "synchronous standby in another AZ with automatic failover. An ALB is already a multi-AZ service " +
      "once its subnets are enabled.",
    notes: [
      { letter: "A", text: "Bigger instances in one AZ all fail together. Termination protection prevents an API call, not an infrastructure failure." },
      { letter: "B", text: "One ALB already spans the AZs you enable on it, so a second is unnecessary complexity — and the instances and database would still be in a single AZ." },
      { letter: "C", text: "Snapshots address data loss after a failure, not availability during one, and an hourly RPO is not what the requirement asks for." }
    ],
    source: '<a href="https://docs.aws.amazon.com/whitepapers/latest/real-time-communication-on-aws/high-availability-and-scalability-on-aws.html" target="_blank" rel="noopener">High availability on AWS</a>'
  },

  {
    id: 45,
    domain: "Design Resilient Architectures",
    skills: ["FIFO queues", "Ordering"],
    question:
      "A payments service must process transactions for each customer account in the exact order they " +
      "were submitted, and must never process the same transaction twice. Throughput is around 200 " +
      "messages a second. What should the architect use?",
    options: [
      "An SQS standard queue with idempotency keys checked against DynamoDB",
      "An SQS FIFO queue with the customer account ID as the message group ID",
      "An SNS standard topic subscribed to by the payment processor",
      "An SQS standard queue with a visibility timeout longer than the processing time"
    ],
    answer: 1,
    explanation:
      "An <strong>SQS FIFO queue</strong> guarantees ordering within a <strong>message group</strong> and " +
      "provides exactly-once processing through deduplication. Using the customer account ID as the " +
      "message group ID preserves order per customer while still allowing different customers to be " +
      "processed in parallel. FIFO handles 300 messages a second without batching, comfortably above the " +
      "stated 200.",
    notes: [
      { letter: "A", text: "Idempotency keys prevent double processing but do nothing about ordering, which standard queues do not guarantee at all." },
      { letter: "C", text: "SNS is a fan-out notification service with no ordering guarantee on standard topics and no durable buffer for the consumer." },
      { letter: "D", text: "A longer visibility timeout reduces accidental redelivery but a standard queue still makes no ordering guarantee, and duplicates remain possible." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/FIFO-queues.html" target="_blank" rel="noopener">Amazon SQS FIFO queues</a>'
  },

  /* ══════════════════  Design High-Performing Architectures  ══════════════════ */

  {
    id: 46,
    domain: "Design High-Performing Architectures",
    skills: ["DynamoDB", "Hot partitions"],
    question:
      "A DynamoDB table is provisioned with 10,000 write capacity units but the application receives " +
      "ProvisionedThroughputExceededException errors while CloudWatch shows consumed capacity averaging " +
      "3,000 WCU. The partition key is the current date. What is the cause?",
    options: [
      "The table needs a local secondary index to spread the writes",
      "Auto scaling has not had time to increase the provisioned capacity",
      "All writes for a given day target one partition, so a single partition's throughput limit is being hit",
      "The items exceed the 400 KB maximum size and are being rejected"
    ],
    answer: 2,
    explanation:
      "A partition key of \"today's date\" has almost no cardinality: every write on a given day hashes " +
      "to the same partition, and a single partition is limited to 1,000 WCU and 3,000 RCU regardless of " +
      "how much the table as a whole is provisioned. This is a <strong>hot partition</strong>, and the " +
      "fix is a high-cardinality partition key — or write sharding, appending a random suffix to spread " +
      "the day's writes across many partition keys.",
    notes: [
      { letter: "A", text: "An LSI shares the table's partitioning and its capacity, so it would not relieve a hot partition — and an LSI cannot be added to an existing table anyway." },
      { letter: "B", text: "Auto scaling adjusts table-level capacity, which is already far above what is being consumed. It cannot help a single partition's hard limit." },
      { letter: "D", text: "An oversized item produces a validation error, not a throughput exception." }
    ],
    source: '<a href="https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/bp-partition-key-design.html" target="_blank" rel="noopener">Designing partition keys</a>'
  },

  {
    id: 47,
    domain: "Design High-Performing Architectures",
    skills: ["ElastiCache", "Read scaling"],
    question:
      "A read-heavy product catalogue on Amazon RDS is struggling: the same few thousand items are " +
      "queried constantly and database CPU is saturated. The team wants sub-millisecond reads for those " +
      "items with minimal application change.",
    options: [
      "Add an Amazon ElastiCache for Redis cluster in front of the database and cache query results",
      "Migrate the catalogue to Amazon Redshift",
      "Add three RDS read replicas and load balance reads across them",
      "Increase the RDS instance size to the largest available in the family"
    ],
    answer: 0,
    explanation:
      "A small, hot working set queried repeatedly is the textbook case for a <strong>cache</strong>. " +
      "<strong>ElastiCache for Redis</strong> serves those items from memory in sub-millisecond time, " +
      "removes the repeated load from the database entirely, and is cheaper than adding database " +
      "capacity. The application change is a cache lookup before the query.",
    notes: [
      { letter: "B", text: "Redshift is a columnar data warehouse for analytical queries over large scans. It is markedly worse than RDS for single-row catalogue lookups." },
      { letter: "C", text: "Replicas help, but each costs a full instance, replica reads are eventually consistent, and they still hit disk — nowhere near sub-millisecond." },
      { letter: "D", text: "Vertical scaling buys headroom at increasing cost, does not reach sub-millisecond latency, and leaves the same query repeatedly recomputed." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/elasticache-use-cases.html" target="_blank" rel="noopener">Caching strategies</a>'
  },

  {
    id: 48,
    domain: "Design High-Performing Architectures",
    skills: ["Lambda", "Cold starts"],
    question:
      "A latency-sensitive API backed by AWS Lambda meets its target during busy periods, but the first " +
      "requests after a quiet spell take over two seconds. What should the architect configure?",
    options: [
      "Reserved concurrency on the function",
      "A larger memory allocation and a shorter timeout",
      "An SQS queue in front of the function to smooth invocations",
      "Provisioned concurrency on the function's published version or alias"
    ],
    answer: 3,
    explanation:
      "The symptom is a <strong>cold start</strong>: after idle time, Lambda must create a new execution " +
      "environment and run the initialisation code. <strong>Provisioned concurrency</strong> keeps a " +
      "configured number of environments initialised and warm, so requests are served immediately. It is " +
      "configured against a version or alias, not against <code>$LATEST</code>.",
    notes: [
      { letter: "A", text: "Reserved concurrency does the opposite job: it caps how many instances of the function may run, usually to protect a downstream system. It does not keep anything warm." },
      { letter: "B", text: "More memory speeds execution once running and can shorten initialisation slightly, but it does not remove the cold start, and a shorter timeout does nothing at all here." },
      { letter: "C", text: "A queue makes invocation asynchronous, which raises end-to-end latency rather than lowering it, and is wrong for a synchronous API." }
    ],
    source: '<a href="https://docs.aws.amazon.com/lambda/latest/dg/provisioned-concurrency.html" target="_blank" rel="noopener">Lambda provisioned concurrency</a>'
  },

  {
    id: 49,
    domain: "Design High-Performing Architectures",
    skills: ["FSx", "Windows workloads"],
    question:
      "A Windows application fleet needs a shared file store accessed over SMB, with Active Directory " +
      "integration for per-user permissions and support for DFS namespaces. Which service should be " +
      "used?",
    options: [
      "Amazon EFS with the instances joined to the domain",
      "Amazon FSx for Windows File Server",
      "Amazon S3 with the AWS Storage Gateway file interface",
      "Amazon FSx for Lustre linked to an S3 bucket"
    ],
    answer: 1,
    explanation:
      "<strong>FSx for Windows File Server</strong> is a fully managed native Windows filesystem: SMB " +
      "protocol, integration with AWS Managed Microsoft AD or a self-managed domain, NTFS ACLs, shadow " +
      "copies and DFS namespaces. Whenever a question says Windows and SMB, this is the answer.",
    notes: [
      { letter: "A", text: "EFS speaks NFS only. Windows clients cannot mount it natively, and it has no NTFS ACL or Active Directory model." },
      { letter: "C", text: "File Gateway presents S3 as SMB or NFS but is designed for hybrid on-premises access to cloud storage, not as a high-performance shared filesystem for an in-VPC fleet, and it lacks the full Windows semantics." },
      { letter: "D", text: "FSx for Lustre is a high-performance Linux filesystem for HPC and machine learning. It does not serve SMB to Windows clients." }
    ],
    source: '<a href="https://docs.aws.amazon.com/fsx/latest/WindowsGuide/what-is.html" target="_blank" rel="noopener">Amazon FSx for Windows File Server</a>'
  },

  {
    id: 50,
    domain: "Design High-Performing Architectures",
    skills: ["Athena", "Query cost and speed"],
    question:
      "A team queries several terabytes of JSON log files in Amazon S3 with Amazon Athena. Queries are " +
      "slow and expensive. Which two changes would most improve both? (Choose TWO.)",
    options: [
      "Convert the data to a columnar format such as Apache Parquet",
      "Increase the Athena workgroup's query result reuse window to 24 hours",
      "Partition the data in S3 by date and filter on the partition key",
      "Move the data to S3 Standard-Infrequent Access",
      "Enable S3 Transfer Acceleration on the bucket"
    ],
    answer: [0, 2],
    explanation:
      "Athena is billed per <strong>terabyte scanned</strong>, so both speed and cost improve by scanning " +
      "less. A <strong>columnar format like Parquet</strong> means only the columns a query references " +
      "are read, and it compresses far better than JSON. <strong>Partitioning</strong> by a column the " +
      "queries filter on — typically date — lets Athena skip whole prefixes entirely. Together they " +
      "routinely cut scanned bytes by an order of magnitude or more.",
    notes: [
      { letter: "B", text: "Result reuse helps only when the identical query is re-run within the window. It does nothing for the first execution or for varied queries." },
      { letter: "D", text: "IA changes storage price and adds a retrieval charge. Athena still scans exactly the same bytes, so query time is unchanged and per-query cost may rise." },
      { letter: "E", text: "Transfer Acceleration speeds uploads from distant clients. Athena reads from S3 within the Region and is unaffected." }
    ],
    source: '<a href="https://docs.aws.amazon.com/athena/latest/ug/performance-tuning.html" target="_blank" rel="noopener">Athena performance tuning</a>'
  },

  {
    id: 51,
    domain: "Design High-Performing Architectures",
    skills: ["EBS", "Volume selection"],
    question:
      "A database instance needs a data volume delivering a sustained 12,000 IOPS at the lowest cost. " +
      "The volume will be 200 GB. Which EBS configuration should the architect choose?",
    options: [
      "A 4 TiB gp2 volume, sized up so that its baseline reaches 12,000 IOPS",
      "A 200 GiB io2 volume provisioned at 12,000 IOPS",
      "A 200 GiB gp3 volume with 12,000 provisioned IOPS",
      "A 200 GiB st1 volume, which delivers high throughput"
    ],
    answer: 2,
    explanation:
      "<strong>gp3 decouples performance from capacity</strong>: you provision IOPS independently of " +
      "size, up to 16,000. A 200 GiB gp3 volume with 12,000 provisioned IOPS meets the requirement " +
      "exactly and is the cheapest option that does — gp3 is roughly 20% cheaper per GB than gp2 before " +
      "the saved capacity is even counted.",
    notes: [
      { letter: "A", text: "This is the gp2 workaround the question is testing: gp2 gives 3 IOPS per GiB, so 12,000 IOPS needs a 4 TiB volume — paying for 20 times the storage actually required." },
      { letter: "B", text: "io2 reaches far higher IOPS and offers higher durability, but it costs substantially more per provisioned IOPS. It is only correct above gp3's 16,000 ceiling or when sub-millisecond latency or Multi-Attach is required." },
      { letter: "D", text: "st1 is a throughput-optimised HDD. It is poor at the random I/O a database performs, and cannot be used as a boot volume either." }
    ],
    source: '<a href="https://docs.aws.amazon.com/ebs/latest/userguide/general-purpose.html" target="_blank" rel="noopener">General purpose SSD volumes</a>'
  },

  {
    id: 52,
    domain: "Design High-Performing Architectures",
    skills: ["CloudFront", "Global latency"],
    question:
      "A media site hosted in us-east-1 serves large static images and video to users worldwide. " +
      "European and Asian users report slow page loads, and origin bandwidth costs are high. What is the " +
      "most appropriate change?",
    options: [
      "Deploy replica web servers in European and Asian Regions with Route 53 latency routing",
      "Enable S3 Transfer Acceleration on the media bucket",
      "Move the media to S3 Intelligent-Tiering",
      "Put an Amazon CloudFront distribution in front of the origin and serve the media through it"
    ],
    answer: 3,
    explanation:
      "<strong>CloudFront</strong> caches the static media at edge locations close to users, which fixes " +
      "the latency, and simultaneously cuts origin cost twice over: fewer requests reach the origin, and " +
      "origin-to-CloudFront transfer is free while CloudFront's egress is cheaper than direct egress. " +
      "This is the standard answer for globally distributed static content.",
    notes: [
      { letter: "A", text: "Replicating the whole stack into more Regions is far more expensive and operationally heavy than caching static assets, which is all the scenario requires." },
      { letter: "B", text: "Transfer Acceleration optimises <em>uploads</em> to a bucket. The problem described is downloads." },
      { letter: "C", text: "Intelligent-Tiering is a cost feature for objects with unknown access patterns. It changes neither latency nor egress cost." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html" target="_blank" rel="noopener">What is Amazon CloudFront</a>'
  },

  {
    id: 53,
    domain: "Design High-Performing Architectures",
    skills: ["Placement groups", "HPC"],
    question:
      "A computational fluid dynamics simulation runs across 40 EC2 instances using MPI. The team needs " +
      "the lowest possible inter-node latency and the highest network throughput between the instances.",
    options: [
      "A cluster placement group with Elastic Fabric Adapters attached to the instances",
      "A spread placement group across three Availability Zones",
      "A partition placement group with each partition in a different Availability Zone",
      "Instances in separate subnets connected by a Transit Gateway"
    ],
    answer: 0,
    explanation:
      "A <strong>cluster placement group</strong> packs instances onto closely coupled hardware in a " +
      "single Availability Zone, giving the lowest latency and highest per-flow bandwidth available. An " +
      "<strong>Elastic Fabric Adapter</strong> adds OS-bypass networking, which is what MPI workloads " +
      "need to scale. The pairing of MPI with cluster placement plus EFA is a standard exam answer.",
    notes: [
      { letter: "B", text: "Spread placement deliberately separates instances onto distinct hardware for fault isolation, which increases latency — the opposite of the requirement." },
      { letter: "C", text: "Partition placement groups isolate racks for large distributed data systems. Spreading across AZs adds latency between nodes." },
      { letter: "D", text: "Extra network hops through a Transit Gateway increase latency, and none of this addresses the interconnect performance MPI depends on." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/placement-groups.html" target="_blank" rel="noopener">Placement groups</a>'
  },

  {
    id: 54,
    domain: "Design High-Performing Architectures",
    skills: ["DynamoDB", "Indexing"],
    question:
      "An existing DynamoDB table uses customerId as its partition key. A new feature must query orders " +
      "by status, which is a non-key attribute. The table already holds 200 million items and cannot be " +
      "recreated. What should the architect do?",
    options: [
      "Create a local secondary index on the status attribute",
      "Create a global secondary index with status as the partition key",
      "Run a Scan with a filter expression on status for each query",
      "Add status to the table's primary key as a sort key"
    ],
    answer: 1,
    explanation:
      "A <strong>global secondary index</strong> can be created at any time on an existing table and can " +
      "use a completely different partition key — here <code>status</code> — so the new query pattern " +
      "becomes an efficient <code>Query</code> rather than a table scan. It has its own capacity and is " +
      "eventually consistent, both of which are acceptable for this use.",
    notes: [
      { letter: "A", text: "An LSI can only be created at the same time as the table, and it must share the table's partition key — neither is possible here." },
      { letter: "C", text: "A Scan reads all 200 million items and filters afterwards, so it is charged for everything it reads. It is the classic wrong answer to a DynamoDB access-pattern question." },
      { letter: "D", text: "A table's primary key is immutable after creation, so this would mean recreating and migrating the table — which the question rules out." }
    ],
    source: '<a href="https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GSI.html" target="_blank" rel="noopener">Global secondary indexes</a>'
  },

  {
    id: 55,
    domain: "Design High-Performing Architectures",
    skills: ["Compute selection", "Long-running jobs"],
    question:
      "A genomics pipeline processes each sample for 45 to 90 minutes. Samples arrive irregularly, " +
      "sometimes hundreds at once and sometimes none for a day. The team wants no idle capacity and no " +
      "cluster to manage.",
    options: [
      "AWS Lambda functions triggered by each sample's arrival",
      "A fixed fleet of EC2 instances sized for the largest expected burst",
      "Amazon EMR with a long-running cluster",
      "An Application Load Balancer distributing samples to a small EC2 fleet",
      "AWS Batch with a Fargate or EC2 compute environment that scales from zero"
    ],
    answer: 4,
    explanation:
      "<strong>AWS Batch</strong> is built for exactly this: jobs are submitted to a queue, Batch " +
      "provisions compute to match the queue, and the compute environment scales back to zero when the " +
      "queue is empty. Jobs running well beyond Lambda's limit are fine, and with a Spot compute " +
      "environment the cost falls further.",
    notes: [
      { letter: "A", text: "Lambda has a hard 15-minute execution limit. A 45-to-90-minute job cannot run on it under any configuration." },
      { letter: "B", text: "Sizing for the largest burst means paying for it permanently, which directly contradicts the no-idle-capacity requirement." },
      { letter: "C", text: "EMR is for distributed frameworks like Spark and Hadoop, and a long-running cluster is idle capacity by definition." },
      { letter: "D", text: "A load balancer distributes synchronous requests; this is asynchronous batch work, and the fleet still has to be sized and managed." }
    ],
    source: '<a href="https://docs.aws.amazon.com/batch/latest/userguide/what-is-batch.html" target="_blank" rel="noopener">What is AWS Batch</a>'
  },

  {
    id: 56,
    domain: "Design High-Performing Architectures",
    skills: ["Database selection", "Access patterns"],
    question:
      "A social application must answer questions such as \"which of my connections also know this " +
      "person, within three degrees of separation\". The dataset is highly interconnected and the " +
      "queries traverse many relationships. Which database is most appropriate?",
    options: [
      "Amazon DynamoDB with a global secondary index on each relationship type",
      "Amazon RDS for PostgreSQL with recursive common table expressions",
      "Amazon Neptune",
      "Amazon OpenSearch Service with nested documents"
    ],
    answer: 2,
    explanation:
      "<strong>Amazon Neptune</strong> is a purpose-built graph database. Traversing relationships is its " +
      "native operation, and multi-hop queries expressed in Gremlin, openCypher or SPARQL run in " +
      "milliseconds where a relational join of the same depth degrades sharply. Social networks, " +
      "recommendation engines and fraud rings are its canonical use cases.",
    notes: [
      { letter: "A", text: "DynamoDB is excellent at key-based lookups but has no traversal primitive — a three-hop query becomes many round trips assembled in application code." },
      { letter: "B", text: "Recursive CTEs work but performance falls away quickly with depth and breadth on a highly connected dataset; this is the classic case for moving off relational." },
      { letter: "D", text: "OpenSearch is for full-text search and analytics over documents, not for traversing relationships between them." }
    ],
    source: '<a href="https://docs.aws.amazon.com/neptune/latest/userguide/intro.html" target="_blank" rel="noopener">Amazon Neptune</a>'
  },

  {
    id: 57,
    domain: "Design High-Performing Architectures",
    skills: ["Hybrid connectivity", "Direct Connect"],
    question:
      "An on-premises data centre needs a connection to AWS with consistent low latency and 10 Gbps of " +
      "bandwidth for a data-intensive application, plus encryption of all traffic in transit. What " +
      "should the architect design?",
    options: [
      "A Site-to-Site VPN over the internet with accelerated VPN enabled",
      "AWS Direct Connect alone, which encrypts traffic by default",
      "Two Site-to-Site VPN tunnels with equal-cost multi-path routing",
      "AWS Direct Connect with a Site-to-Site VPN running over it"
    ],
    answer: 3,
    explanation:
      "<strong>Direct Connect</strong> supplies the dedicated bandwidth and consistent latency, but it is " +
      "a <strong>private circuit, not an encrypted one</strong>. Running an IPsec <strong>Site-to-Site " +
      "VPN over the Direct Connect link</strong> adds encryption while keeping the traffic off the " +
      "public internet. (MACsec is the alternative on supporting connections.)",
    notes: [
      { letter: "A", text: "A VPN traverses the internet, so latency is variable — the requirement for consistency rules it out — and a single tunnel is capped around 1.25 Gbps." },
      { letter: "B", text: "The bandwidth and latency are right but the claim is wrong: Direct Connect provides no encryption on its own. This is the distractor the question is built around." },
      { letter: "C", text: "Multiple tunnels raise aggregate throughput somewhat but still ride the public internet with variable latency, and reaching 10 Gbps this way is impractical." }
    ],
    source: '<a href="https://docs.aws.amazon.com/directconnect/latest/UserGuide/encryption-in-transit.html" target="_blank" rel="noopener">Direct Connect encryption in transit</a>'
  },

  {
    id: 58,
    domain: "Design High-Performing Architectures",
    skills: ["API Gateway", "Caching"],
    question:
      "A REST API fronted by Amazon API Gateway serves a reference dataset that changes once a day, but " +
      "every request currently invokes a Lambda function and queries DynamoDB. The team wants lower " +
      "latency and fewer backend invocations with minimal code change.",
    options: [
      "Enable API Gateway caching on the stage with an appropriate TTL",
      "Increase the Lambda function's memory allocation",
      "Add a DynamoDB Accelerator cluster and repoint the function at it",
      "Switch the API from REST to HTTP API type"
    ],
    answer: 0,
    explanation:
      "<strong>API Gateway stage caching</strong> stores responses at the API layer keyed by the request " +
      "parameters, so repeated requests are answered without invoking Lambda or touching DynamoDB at " +
      "all. For data that changes daily a long TTL is appropriate, and enabling it is a stage setting " +
      "rather than a code change — which is exactly what the question asks for.",
    notes: [
      { letter: "B", text: "More memory speeds the function up but every request still invokes it and still queries DynamoDB, so neither invocation count nor most of the latency changes." },
      { letter: "C", text: "DAX would accelerate the DynamoDB read, but Lambda is still invoked on every request and DAX requires a client change in the function." },
      { letter: "D", text: "HTTP APIs are cheaper and slightly faster, but they do not support response caching at all — this would remove the option entirely." }
    ],
    source: '<a href="https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-caching.html" target="_blank" rel="noopener">API Gateway caching</a>'
  },

  {
    id: 59,
    domain: "Design High-Performing Architectures",
    skills: ["Aurora", "Read scaling"],
    question:
      "An Aurora MySQL cluster serves a workload whose read traffic has grown to five times its write " +
      "traffic. Reads must be spread automatically across replicas without the application tracking " +
      "individual instance endpoints. What should be used?",
    options: [
      "The cluster endpoint, which load balances all connections",
      "The reader endpoint, with Aurora replicas added to the cluster",
      "A Network Load Balancer in front of the replica instances",
      "Route 53 weighted records pointing at each replica's instance endpoint"
    ],
    answer: 1,
    explanation:
      "Aurora provides a <strong>reader endpoint</strong> that load balances connections across all " +
      "available Aurora replicas and updates automatically as replicas are added, removed or promoted. " +
      "The application points its read traffic at that single endpoint and its writes at the cluster " +
      "endpoint.",
    notes: [
      { letter: "A", text: "The cluster endpoint always resolves to the current <em>writer</em>. Sending reads there is exactly the problem being solved." },
      { letter: "C", text: "Placing a load balancer in front of database instances is unnecessary — Aurora already provides this — and it would not track failover or replica membership." },
      { letter: "D", text: "Weighted DNS records must be maintained by hand as the cluster changes, and DNS caching would send traffic to instances that have been removed." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/Aurora.Overview.Endpoints.html" target="_blank" rel="noopener">Aurora endpoints</a>'
  },

  {
    id: 60,
    domain: "Design High-Performing Architectures",
    skills: ["S3 performance", "Large uploads"],
    question:
      "Users in Australia upload 8 GB video files to an S3 bucket in eu-west-1. Uploads are slow and " +
      "frequently fail near completion, forcing a full restart. Which two-part change addresses both " +
      "problems?",
    options: [
      "Enable versioning and use S3 Batch Operations to retry failed uploads",
      "Move the bucket to S3 One Zone-IA and enable requester pays",
      "Use multipart upload from the client and enable S3 Transfer Acceleration on the bucket",
      "Create a CloudFront distribution and have clients upload through it"
    ],
    answer: 2,
    explanation:
      "<strong>Multipart upload</strong> splits the file into parts that upload in parallel and are " +
      "retried individually, so a failure near the end costs one part rather than the whole 8 GB — and " +
      "it is mandatory above 5 GB in any case. <strong>Transfer Acceleration</strong> routes the upload " +
      "to the nearest CloudFront edge and then over the AWS backbone to the bucket, which is where the " +
      "speed improvement for a long-distance upload comes from.",
    notes: [
      { letter: "A", text: "Versioning keeps old copies of completed objects and Batch Operations acts on existing objects. Neither has anything to do with an upload that never finishes." },
      { letter: "B", text: "One Zone-IA reduces durability and requester pays shifts who is billed; neither affects upload speed or reliability." },
      { letter: "D", text: "CloudFront is optimised for distributing content outward. Transfer Acceleration is the S3 feature that uses the same edge network for inbound transfers." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/transfer-acceleration.html" target="_blank" rel="noopener">S3 Transfer Acceleration</a>'
  },

  {
    id: 61,
    domain: "Design High-Performing Architectures",
    skills: ["Streaming ingestion", "Least overhead"],
    question:
      "Application servers emit around 2 TB of log data a day that must land in Amazon S3 in near real " +
      "time, be converted to Parquet on the way, and require no consumer code or shard management. Which " +
      "service should be used?",
    options: [
      "Amazon Kinesis Data Streams with a Lambda consumer writing to S3",
      "Amazon SQS with worker instances batching to S3",
      "Amazon MSK with a Kafka Connect S3 sink",
      "Amazon Data Firehose with record format conversion to Parquet, delivering to S3"
    ],
    answer: 3,
    explanation:
      "<strong>Amazon Data Firehose</strong> is a fully managed delivery pipeline: no shards, no " +
      "consumers, no scaling decisions. It buffers records and writes them to S3 on a size or time " +
      "threshold, and its built-in <strong>record format conversion</strong> transforms JSON to Parquet " +
      "using a Glue Data Catalog schema en route. That covers every part of the requirement with the " +
      "least operational overhead.",
    notes: [
      { letter: "A", text: "Data Streams requires you to manage shards and write and operate a consumer, which is precisely the overhead being avoided." },
      { letter: "B", text: "SQS plus worker instances means a fleet to size, patch and scale, and format conversion would have to be hand-written." },
      { letter: "C", text: "MSK is the answer when the application already speaks Kafka. Running a cluster and a Connect fleet is far more operational work than Firehose." }
    ],
    source: '<a href="https://docs.aws.amazon.com/firehose/latest/dev/record-format-conversion.html" target="_blank" rel="noopener">Firehose record format conversion</a>'
  },

  {
    id: 62,
    domain: "Design High-Performing Architectures",
    skills: ["EC2 sizing", "Instance families"],
    question:
      "An in-memory analytics application holds a 600 GB working set and shows low CPU utilisation but " +
      "constant swapping. Which two actions would most improve performance? (Choose TWO.)",
    options: [
      "Move to a compute optimised C-family instance with more vCPUs",
      "Move to a memory optimised R- or X-family instance sized above the working set",
      "Attach a larger gp3 volume with higher provisioned IOPS",
      "Install the CloudWatch agent so memory utilisation is visible for right-sizing",
      "Enable T-family burstable credits on the existing instance"
    ],
    answer: [1, 3],
    explanation:
      "Swapping with low CPU is the signature of a <strong>memory-bound</strong> workload, so the fix is " +
      "an <strong>R- or X-family memory optimised instance</strong> with enough RAM to hold the working " +
      "set. The second action matters because <strong>memory is not a default EC2 metric</strong> — the " +
      "CloudWatch agent must be installed before memory utilisation can be seen at all, which is what " +
      "makes right-sizing evidence-based rather than a guess.",
    notes: [
      { letter: "A", text: "The C family optimises for CPU, which the scenario says is already underused. More vCPUs would not reduce swapping." },
      { letter: "C", text: "Faster storage makes swapping less catastrophic but does not stop it. Treating a memory shortage with disk is a workaround, not a fix." },
      { letter: "E", text: "Burstable credits apply to CPU on T-family instances and have nothing to do with memory; T instances would also be a poor fit for a 600 GB working set." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/memory-optimized-instances.html" target="_blank" rel="noopener">Memory optimized instances</a>'
  },

  {
    id: 63,
    domain: "Design High-Performing Architectures",
    skills: ["Redshift", "Analytics"],
    question:
      "A business intelligence team runs complex joins and aggregations over 40 TB of structured sales " +
      "data many times a day, and needs consistently fast dashboards. Occasional queries also need to " +
      "reach older data archived in S3 without loading it. What should the architect propose?",
    options: [
      "Amazon Redshift with RA3 nodes, using Redshift Spectrum for the archived S3 data",
      "Amazon Athena querying all the data directly in S3",
      "Amazon RDS for PostgreSQL with several read replicas",
      "Amazon DynamoDB with global secondary indexes on the aggregation columns"
    ],
    answer: 0,
    explanation:
      "Repeated complex analytical queries at consistently low latency is the case for a data warehouse: " +
      "<strong>Amazon Redshift</strong>, with RA3 nodes so compute and managed storage scale separately. " +
      "<strong>Redshift Spectrum</strong> then queries the archived data in place in S3 from the same " +
      "cluster, so cold data need never be loaded.",
    notes: [
      { letter: "B", text: "Athena is excellent for occasional ad-hoc queries but is priced per TB scanned and offers no consistently fast dashboard performance for repeated heavy joins." },
      { letter: "C", text: "A row-oriented OLTP engine is the wrong shape for 40 TB of analytical scans; replicas add read capacity but not columnar performance." },
      { letter: "D", text: "DynamoDB has no join or aggregation capability — those would have to be precomputed in application code." }
    ],
    source: '<a href="https://docs.aws.amazon.com/redshift/latest/dg/c-using-spectrum.html" target="_blank" rel="noopener">Amazon Redshift Spectrum</a>'
  },

  {
    id: 64,
    domain: "Design High-Performing Architectures",
    skills: ["DynamoDB", "Microsecond reads"],
    question:
      "A DynamoDB-backed leaderboard is read millions of times per minute and the team needs response " +
      "times in microseconds. Writes are comparatively rare. What should be added?",
    options: [
      "An ElastiCache for Memcached cluster in front of the table",
      "More provisioned read capacity units with auto scaling",
      "A DynamoDB Accelerator (DAX) cluster",
      "A global secondary index on the score attribute"
    ],
    answer: 2,
    explanation:
      "<strong>DAX</strong> is a write-through cache built specifically for DynamoDB. It delivers " +
      "<strong>microsecond</strong> read latency where DynamoDB itself delivers single-digit " +
      "milliseconds, and it is API-compatible, so the change is swapping the client rather than " +
      "rewriting data access.",
    notes: [
      { letter: "A", text: "Memcached could cache the results, but it requires cache-management code, invalidation logic and a separate access pattern — DAX does this natively for DynamoDB." },
      { letter: "B", text: "More capacity removes throttling but does not change per-request latency: DynamoDB reads remain in the single-digit millisecond range." },
      { letter: "D", text: "A GSI supports a different query pattern. It does not reduce read latency below DynamoDB's baseline." }
    ],
    source: '<a href="https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DAX.html" target="_blank" rel="noopener">DynamoDB Accelerator (DAX)</a>'
  },

  {
    id: 65,
    domain: "Design High-Performing Architectures",
    skills: ["Search", "Log analytics"],
    question:
      "An operations team needs to search application logs interactively, build near-real-time " +
      "dashboards over them, and be alerted when error rates rise. Which service is the best fit?",
    options: [
      "Amazon Athena over logs stored in S3",
      "Amazon OpenSearch Service with OpenSearch Dashboards",
      "Amazon Redshift with logs loaded hourly",
      "Amazon CloudWatch Logs with a metric filter only"
    ],
    answer: 1,
    explanation:
      "<strong>OpenSearch Service</strong> is built for interactive full-text search over log data, with " +
      "<strong>OpenSearch Dashboards</strong> for near-real-time visualisation and built-in alerting on " +
      "query results. That combination — search, dashboards and alerts over logs — is what distinguishes " +
      "it from the alternatives.",
    notes: [
      { letter: "A", text: "Athena is ad-hoc SQL over S3, priced per TB scanned. It is the cheaper choice for occasional queries of archived logs but is not interactive search and has no dashboarding or alerting." },
      { letter: "C", text: "Hourly loads are not near real time, and a warehouse is a poor fit for free-text log search." },
      { letter: "D", text: "Metric filters produce metrics and alarms, which covers the alerting requirement alone — it gives no interactive search across log content or dashboards over it." }
    ],
    source: '<a href="https://docs.aws.amazon.com/opensearch-service/latest/developerguide/what-is.html" target="_blank" rel="noopener">Amazon OpenSearch Service</a>'
  },

  /* ══════════════════  Design Cost-Optimized Architectures  ══════════════════ */

  {
    id: 66,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Spot Instances", "Batch workloads"],
    question:
      "A nightly data processing job runs on 200 EC2 instances for about three hours. The job checkpoints " +
      "its progress, can be interrupted and resumed, and has no fixed completion deadline. What is the " +
      "most cost-effective purchasing option?",
    options: [
      "Standard Reserved Instances for all 200 instances",
      "On-Demand Instances, stopped when the job completes",
      "Spot Instances, requested across several instance types and Availability Zones",
      "A Compute Savings Plan sized to the nightly peak"
    ],
    answer: 2,
    explanation:
      "The workload is <strong>interruptible, checkpointed and deadline-flexible</strong> — the exact " +
      "profile Spot exists for, at up to <strong>90% off</strong> On-Demand. Requesting several instance " +
      "types across multiple Availability Zones diversifies the capacity pools so a single pool being " +
      "reclaimed does not stall the whole job.",
    notes: [
      { letter: "A", text: "Reserved Instances are billed for the entire term whether or not they run. For three hours a night that is roughly a 12% utilisation of what you are paying for." },
      { letter: "B", text: "On-Demand is safe and simple but is the most expensive per hour, and none of the workload's flexibility is being converted into savings." },
      { letter: "D", text: "A Savings Plan commits to an hourly spend across all 24 hours. A job running three hours a night would leave most of that commitment unused." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-spot-instances.html" target="_blank" rel="noopener">Amazon EC2 Spot Instances</a>'
  },

  {
    id: 67,
    domain: "Design Cost-Optimized Architectures",
    skills: ["S3 storage classes", "Unknown access patterns"],
    question:
      "A company stores 40 TB of documents in Amazon S3 Standard. Some are read daily, some once a year, " +
      "and the pattern for any given document is unpredictable and changes over time. All must remain " +
      "available in milliseconds. What is the most cost-effective configuration?",
    options: [
      "S3 Intelligent-Tiering for all objects",
      "A lifecycle policy moving all objects to S3 Standard-IA after 30 days",
      "A lifecycle policy moving all objects to S3 Glacier Instant Retrieval after 30 days",
      "S3 One Zone-IA for all objects"
    ],
    answer: 0,
    explanation:
      "<strong>S3 Intelligent-Tiering</strong> is designed precisely for unknown or changing access " +
      "patterns. It monitors each object and moves it between frequent, infrequent and archive access " +
      "tiers automatically, with <strong>no retrieval charges and no minimum storage duration</strong>, " +
      "for a small per-object monitoring fee. Objects that become hot again move back with no penalty.",
    notes: [
      { letter: "B", text: "A blanket move to Standard-IA punishes the documents that are read daily: IA carries a per-GB retrieval fee and a 30-day minimum, so frequently read objects can cost more than in Standard." },
      { letter: "C", text: "Glacier Instant Retrieval is cheaper to store but has a 90-day minimum duration and higher retrieval costs, which is a poor fit for objects that may be read daily." },
      { letter: "D", text: "One Zone-IA stores data in a single Availability Zone, which is a durability reduction the scenario never asked for, and it has the same retrieval-fee problem." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/intelligent-tiering-overview.html" target="_blank" rel="noopener">S3 Intelligent-Tiering</a>'
  },

  {
    id: 68,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Data transfer", "NAT gateway"],
    question:
      "A company's bill shows a large and growing NAT gateway data-processing charge. Investigation shows " +
      "that private-subnet instances pull 40 TB a month from Amazon S3 and write 10 TB to Amazon " +
      "DynamoDB. What change will most reduce this cost?",
    options: [
      "Replace the NAT gateway with a NAT instance on a smaller EC2 type",
      "Move the S3 data to a cheaper storage class",
      "Enable S3 Transfer Acceleration to shorten the transfer time",
      "Create gateway VPC endpoints for Amazon S3 and Amazon DynamoDB"
    ],
    answer: 3,
    explanation:
      "<strong>Gateway VPC endpoints</strong> exist for exactly two services — <strong>S3 and " +
      "DynamoDB</strong> — and they are <strong>free</strong>. Adding them to the private subnets' route " +
      "tables takes that 50 TB a month off the NAT gateway entirely, removing the per-GB data-processing " +
      "charge for it, and keeps the traffic on the AWS network as a bonus.",
    notes: [
      { letter: "A", text: "A NAT instance replaces a per-GB charge with an instance you must size, patch and make highly available yourself, and it becomes a bandwidth bottleneck at this volume." },
      { letter: "B", text: "Storage class affects the cost of storing the data, not the cost of moving it through a NAT gateway." },
      { letter: "C", text: "Transfer Acceleration is for uploads from distant clients and would add cost, not remove it. The traffic here is within the Region." }
    ],
    source: '<a href="https://docs.aws.amazon.com/vpc/latest/privatelink/gateway-endpoints.html" target="_blank" rel="noopener">Gateway VPC endpoints</a>'
  },

  {
    id: 69,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Savings Plans", "Commitment models"],
    question:
      "A company runs a steady baseline of compute that it expects to keep for three years, but plans to " +
      "migrate parts of it from EC2 to AWS Fargate and to change instance families as workloads evolve. " +
      "It wants the largest discount compatible with that flexibility.",
    options: [
      "Standard Reserved Instances for the current instance families",
      "A three-year Compute Savings Plan",
      "A three-year EC2 Instance Savings Plan for the current families",
      "Spot Instances with a capacity-optimized allocation strategy"
    ],
    answer: 1,
    explanation:
      "A <strong>Compute Savings Plan</strong> commits to a dollar amount per hour and applies " +
      "automatically across <strong>any instance family, size or Region, and to Fargate and Lambda as " +
      "well</strong>. That flexibility is exactly what the scenario requires, and at three years the " +
      "discount reaches up to 66% — close to a Standard RI without locking the shape of the fleet.",
    notes: [
      { letter: "A", text: "Standard RIs give the deepest discount but are tied to an instance family and cannot be applied to Fargate at all, so the planned migration would strand the commitment." },
      { letter: "C", text: "An EC2 Instance Savings Plan is cheaper than a Compute plan but locks you to a family within a Region and does not cover Fargate — it fails both stated flexibility requirements." },
      { letter: "D", text: "Spot is for interruptible workloads. A steady production baseline expected to run for three years is not a Spot workload." }
    ],
    source: '<a href="https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html" target="_blank" rel="noopener">AWS Savings Plans</a>'
  },

  {
    id: 70,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Cost governance", "Multi-account"],
    question:
      "A finance team must be able to attribute spend to each project across 30 accounts, and be alerted " +
      "before any project exceeds its monthly allocation. Which two measures should be implemented? " +
      "(Choose TWO.)",
    options: [
      "Apply a consistent cost allocation tag to resources and activate it in the billing console",
      "Enable AWS Config in every account to record resource configuration history",
      "Enable Amazon CloudWatch detailed monitoring on all EC2 instances",
      "Create AWS Budgets per project with alerts at defined thresholds",
      "Purchase Reserved Instances in each account separately to isolate costs"
    ],
    answer: [0, 3],
    explanation:
      "<strong>Cost allocation tags</strong> are the mechanism that makes spend attributable: tag " +
      "resources by project, then <strong>activate</strong> the tag key in the billing console so Cost " +
      "Explorer and the Cost and Usage Report can group by it. <strong>AWS Budgets</strong> then provides " +
      "the alerting, with thresholds on actual or forecast spend per project — and budget actions if you " +
      "want to enforce rather than merely notify. Note that tag activation is not retroactive.",
    notes: [
      { letter: "B", text: "Config records configuration state and compliance. It is not a cost attribution or alerting tool." },
      { letter: "C", text: "Detailed monitoring increases metric resolution and adds cost. It tells you nothing about spend by project." },
      { letter: "E", text: "Buying RIs per account actively works against cost efficiency: consolidated billing already shares RI and Savings Plan benefit across the organisation." }
    ],
    source: '<a href="https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/cost-alloc-tags.html" target="_blank" rel="noopener">Using cost allocation tags</a>'
  },

  {
    id: 71,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Right-sizing", "Non-production"],
    question:
      "Development and test environments run 20 EC2 instances continuously, although they are only used " +
      "between 08:00 and 18:00 on weekdays. What is the simplest change with the largest saving?",
    options: [
      "Purchase one-year Reserved Instances for the 20 instances",
      "Migrate the environments to Spot Instances",
      "Use scheduled Auto Scaling actions or an EventBridge rule to stop the instances outside working hours",
      "Move the environments to smaller instance types"
    ],
    answer: 2,
    explanation:
      "The instances are needed for 50 of the 168 hours in a week. <strong>Scheduling them off</strong> " +
      "outside working hours — a scheduled Auto Scaling action, or an EventBridge rule calling " +
      "<code>StopInstances</code> and <code>StartInstances</code> — removes roughly <strong>70% of the " +
      "cost</strong> with no architectural change and no risk to the workload. Nothing else here comes " +
      "close for the effort involved.",
    notes: [
      { letter: "A", text: "Reserved Instances commit to paying for all 168 hours a week. Committing to capacity you use for 30% of the time is the wrong direction entirely." },
      { letter: "B", text: "Spot would save on the hours actually used, but developers being interrupted mid-session is disruptive, and it leaves the other 118 hours a week unaddressed." },
      { letter: "D", text: "Right-sizing helps at the margin, but a smaller instance running 168 hours a week still costs far more than a correctly sized one running 50." }
    ],
    source: '<a href="https://docs.aws.amazon.com/autoscaling/ec2/userguide/ec2-auto-scaling-scheduled-scaling.html" target="_blank" rel="noopener">Scheduled scaling</a>'
  },

  {
    id: 72,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Archival", "Retention"],
    question:
      "Regulatory rules require seven years of retention for audit files. They are essentially never " +
      "read, but if a regulator asks, a 12-hour retrieval window is acceptable. What is the lowest-cost " +
      "storage?",
    options: [
      "S3 Standard-Infrequent Access",
      "S3 Glacier Instant Retrieval",
      "S3 One Zone-Infrequent Access",
      "S3 Glacier Deep Archive"
    ],
    answer: 3,
    explanation:
      "<strong>S3 Glacier Deep Archive</strong> is the cheapest storage AWS offers, intended for data " +
      "retained for years and retrieved rarely. Its standard retrieval takes up to <strong>12 " +
      "hours</strong> (bulk up to 48), which the scenario explicitly accepts, and its 180-day minimum " +
      "duration is irrelevant against a seven-year retention period.",
    notes: [
      { letter: "A", text: "Standard-IA costs several times more per GB than Deep Archive and buys millisecond retrieval that the scenario says is not needed." },
      { letter: "B", text: "Glacier Instant Retrieval is for archives that must come back in milliseconds. Paying for that access speed is wasted here." },
      { letter: "C", text: "One Zone-IA is cheaper than Standard-IA but stores data in a single Availability Zone — an unnecessary durability risk for regulatory records, and still dearer than Deep Archive." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html" target="_blank" rel="noopener">S3 storage classes</a>'
  },

  {
    id: 73,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Serverless economics", "Compute choice"],
    question:
      "An internal API receives roughly 20,000 requests a day, arriving in short bursts during business " +
      "hours and none overnight. It currently runs on two m5.large instances behind a load balancer, " +
      "which are idle most of the time. What change would most reduce cost?",
    options: [
      "Re-implement the API on AWS Lambda behind Amazon API Gateway",
      "Purchase Reserved Instances for the two m5.large instances",
      "Move the two instances into an Auto Scaling group with a minimum of two",
      "Replace the load balancer with a single instance holding an Elastic IP"
    ],
    answer: 0,
    explanation:
      "20,000 requests a day in short bursts leaves the instances idle for most of the 24 hours, and " +
      "idle EC2 capacity is billed in full. <strong>Lambda charges only for execution time</strong>, so " +
      "an intermittent workload of this size typically costs a few dollars a month, and API Gateway " +
      "replaces the load balancer's hourly charge with per-request pricing. This is the canonical " +
      "low-utilisation case for serverless.",
    notes: [
      { letter: "B", text: "Reserved Instances lower the rate on capacity that is mostly idle. Committing for a year to under-used instances is optimising the wrong thing." },
      { letter: "C", text: "A minimum of two keeps exactly the same capacity running, so nothing is saved overnight." },
      { letter: "D", text: "This removes the load balancer charge but also removes redundancy, and the remaining instance is still idle most of the day." }
    ],
    source: '<a href="https://docs.aws.amazon.com/lambda/latest/dg/lambda-billing.html" target="_blank" rel="noopener">Lambda pricing and billing</a>'
  },

  {
    id: 74,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Data migration", "Snow family"],
    question:
      "A company must move 300 TB of archive data from an on-premises data centre to Amazon S3. The site " +
      "has a 200 Mbps internet connection that is also needed for daily business. What should the " +
      "architect recommend?",
    options: [
      "AWS DataSync over the existing internet connection, throttled to off-peak hours",
      "AWS Snowball Edge Storage Optimized devices",
      "S3 Transfer Acceleration with multipart uploads from the data centre",
      "An AWS Site-to-Site VPN with multiple tunnels and parallel uploads"
    ],
    answer: 1,
    explanation:
      "At 200 Mbps, and sharing the link with business traffic, 300 TB would take well over a year. When " +
      "a network transfer would take longer than about a week, the answer is the <strong>Snow " +
      "family</strong>: <strong>Snowball Edge Storage Optimized</strong> devices are shipped to the " +
      "site, loaded locally, and returned to AWS for import into S3, with the data encrypted throughout.",
    notes: [
      { letter: "A", text: "DataSync is the right tool for network transfers, but no scheduling or throttling makes 300 TB fit through a shared 200 Mbps link in a reasonable time." },
      { letter: "C", text: "Transfer Acceleration improves throughput over long distances but cannot exceed the site's own uplink, which is the binding constraint." },
      { letter: "D", text: "A VPN adds encryption overhead to the same 200 Mbps link; extra tunnels do not create bandwidth that is not there." }
    ],
    source: '<a href="https://docs.aws.amazon.com/snowball/latest/developer-guide/whatisedge.html" target="_blank" rel="noopener">AWS Snowball Edge</a>'
  },

  {
    id: 75,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Lifecycle policies", "Versioned buckets"],
    question:
      "Storage costs for a versioning-enabled S3 bucket have tripled in a year, although the number of " +
      "current objects has barely changed. Which two-part lifecycle configuration addresses this?",
    options: [
      "Disable versioning on the bucket and delete all previous versions",
      "Transition current objects to S3 Glacier Deep Archive after one day",
      "Expire non-current versions after a defined retention period, and abort incomplete multipart uploads after 7 days",
      "Enable Requester Pays so consumers absorb the storage cost"
    ],
    answer: 2,
    explanation:
      "In a versioned bucket every overwrite and delete retains the previous version, and " +
      "<strong>incomplete multipart uploads</strong> leave parts that are stored and billed but invisible " +
      "in the normal object listing. A lifecycle rule that <strong>expires non-current versions</strong> " +
      "after a retention period and <strong>aborts incomplete multipart uploads</strong> addresses both " +
      "of the usual causes, and is the standard recommendation for a versioned bucket.",
    notes: [
      { letter: "A", text: "Versioning cannot be disabled once enabled — only suspended — and deleting all previous versions throws away the recovery capability versioning was enabled for." },
      { letter: "B", text: "Archiving current objects after a day would break normal access, and the cost growth is in old versions and orphaned parts, not in current objects." },
      { letter: "D", text: "Requester Pays shifts data transfer and request charges to the requester. Storage is still billed to the bucket owner." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonS3/latest/userguide/lifecycle-configuration-examples.html" target="_blank" rel="noopener">S3 lifecycle configuration examples</a>'
  },

  {
    id: 76,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Database cost", "Read load"],
    question:
      "An RDS for MySQL instance is heavily loaded by read queries, 80% of which request the same small " +
      "set of rows. The team is considering adding three read replicas. What is the more cost-effective " +
      "alternative to evaluate first?",
    options: [
      "Migrating the database to Amazon Redshift",
      "Enabling Multi-AZ, which allows reads from the standby",
      "Converting the instance to a larger memory-optimised type",
      "Sharding the database across four smaller instances",
      "Adding an ElastiCache cluster and serving the repeated reads from cache"
    ],
    answer: 4,
    explanation:
      "Each read replica costs a <strong>full database instance</strong>. A cache costs a fraction of " +
      "that and, because 80% of reads are for the same small set of rows, will absorb the great majority " +
      "of the load. <strong>ElastiCache</strong> is the standard first move for a read-heavy workload " +
      "with a hot working set, and it improves latency at the same time.",
    notes: [
      { letter: "A", text: "Redshift is an analytical warehouse. It is the wrong engine for transactional row lookups and would be a substantial and unnecessary migration." },
      { letter: "B", text: "This is factually wrong for a classic RDS Multi-AZ deployment: the standby serves no read traffic. Only a Multi-AZ DB cluster has readable standbys." },
      { letter: "C", text: "Vertical scaling buys headroom at a steeply rising price and still recomputes the same queries repeatedly." },
      { letter: "D", text: "Sharding is a large application change and significant operational complexity to solve a problem a cache solves in a day." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/elasticache-use-cases.html" target="_blank" rel="noopener">ElastiCache use cases</a>'
  },

  {
    id: 77,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Preventive cost control", "SCPs"],
    question:
      "A company has repeatedly been surprised by developers launching very large GPU instances in " +
      "sandbox accounts. Finance wants it to be impossible rather than merely detected. What should be " +
      "implemented?",
    options: [
      "An AWS Budget with an alert at 80% of the monthly forecast",
      "A Service Control Policy denying ec2:RunInstances for the disallowed instance types",
      "AWS Cost Anomaly Detection with an SNS subscription for the finance team",
      "An AWS Config rule that flags non-compliant instance types"
    ],
    answer: 1,
    explanation:
      "The requirement is <strong>prevention</strong>, and a <strong>Service Control Policy</strong> is " +
      "the only preventive control here. Denying <code>ec2:RunInstances</code> with a condition on " +
      "<code>ec2:InstanceType</code> means the API call fails for every principal in the affected " +
      "accounts, including administrators — the instance is never launched, so there is nothing to " +
      "detect or bill.",
    notes: [
      { letter: "A", text: "Budgets alert after spend has occurred. By the time the threshold trips, the instances have been running." },
      { letter: "C", text: "Anomaly detection is also after the fact, and it reports rather than prevents." },
      { letter: "D", text: "Config detects non-compliance and can remediate, but there is always a window in which the instance exists and is billed." }
    ],
    source: '<a href="https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_scps_examples_ec2.html" target="_blank" rel="noopener">Example SCPs for EC2</a>'
  },

  {
    id: 78,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Hybrid storage", "Tape replacement"],
    question:
      "A company wants to retire its physical tape library but keep using the same on-premises backup " +
      "software, which writes to tape drives over iSCSI. Backups must end up in low-cost cloud archive " +
      "storage. What should the architect propose?",
    options: [
      "AWS DataSync copying the backup files to S3 Glacier Deep Archive nightly",
      "AWS Storage Gateway File Gateway presenting an SMB share for the backup software",
      "AWS Backup with a resource assignment covering the on-premises servers",
      "AWS Storage Gateway Tape Gateway, presenting a virtual tape library to the backup software"
    ],
    answer: 3,
    explanation:
      "<strong>Tape Gateway</strong> presents a <strong>virtual tape library</strong> over iSCSI, so the " +
      "existing backup software continues to write \"tapes\" with no change to its configuration. The " +
      "virtual tapes are stored in S3 and archived to S3 Glacier Flexible Retrieval or Deep Archive. " +
      "Retiring a physical tape library without changing the backup application is precisely what it " +
      "exists for.",
    notes: [
      { letter: "A", text: "DataSync copies files. The backup software writes to tape devices, not to a filesystem, so it would have to be reconfigured — which the requirement rules out." },
      { letter: "B", text: "File Gateway presents NFS or SMB file shares. It does not present tape devices over iSCSI." },
      { letter: "C", text: "AWS Backup orchestrates backups of AWS resources. It does not replace an on-premises backup application or its tape targets." }
    ],
    source: '<a href="https://docs.aws.amazon.com/storagegateway/latest/tgw/WhatIsStorageGateway.html" target="_blank" rel="noopener">AWS Storage Gateway Tape Gateway</a>'
  },

  {
    id: 79,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Right-sizing", "Compute Optimizer"],
    question:
      "A company suspects that many of its 400 EC2 instances are over-provisioned but wants " +
      "recommendations based on measured utilisation rather than guesswork, with no agent deployment " +
      "beyond what is already in place. Which service should be used?",
    options: [
      "AWS Compute Optimizer",
      "AWS Cost Explorer's rightsizing report only",
      "Amazon CloudWatch dashboards built per instance",
      "AWS Systems Manager Inventory"
    ],
    answer: 0,
    explanation:
      "<strong>AWS Compute Optimizer</strong> analyses CloudWatch utilisation history with machine " +
      "learning and recommends specific instance types for EC2, along with recommendations for Auto " +
      "Scaling groups, EBS volumes, Lambda functions and ECS services. It quantifies the expected saving " +
      "and the performance risk of each recommendation, which is exactly the evidence the team wants.",
    notes: [
      { letter: "B", text: "Cost Explorer's rightsizing report is genuinely useful but is narrower — it is largely limited to idle and low-utilisation EC2 instances and does not cover the other resource types." },
      { letter: "C", text: "Dashboards display metrics for a human to interpret across 400 instances. They produce no recommendations." },
      { letter: "D", text: "Systems Manager Inventory catalogues what software is installed. It says nothing about utilisation or sizing." }
    ],
    source: '<a href="https://docs.aws.amazon.com/compute-optimizer/latest/ug/what-is-compute-optimizer.html" target="_blank" rel="noopener">AWS Compute Optimizer</a>'
  },

  {
    id: 80,
    domain: "Design Cost-Optimized Architectures",
    skills: ["Aurora Serverless", "Variable load"],
    question:
      "A departmental reporting database on Amazon Aurora PostgreSQL is busy for two hours each morning " +
      "and almost idle for the rest of the day. The provisioned cluster is sized for the morning peak. " +
      "What change reduces cost while preserving peak performance?",
    options: [
      "Stop the cluster outside the busy period with a scheduled Lambda function",
      "Move the workload to Amazon Athena over exported data in S3",
      "Convert the cluster to Aurora Serverless v2 with a capacity range covering idle and peak",
      "Downsize the instance and add read replicas during the morning"
    ],
    answer: 2,
    explanation:
      "<strong>Aurora Serverless v2</strong> scales capacity in fine increments in response to load, " +
      "within a configured minimum and maximum. Setting a low minimum for the idle period and a maximum " +
      "that covers the morning peak means the cluster is only billed for the capacity it is actually " +
      "using, with no loss of peak performance and no scheduling to maintain.",
    notes: [
      { letter: "A", text: "Aurora clusters can be stopped, but only for up to seven days at a time before restarting automatically, and the database would be unavailable to anyone needing an off-peak query." },
      { letter: "B", text: "Moving to Athena means exporting data and changing every query, and it abandons transactional consistency for a reporting database that presumably reads live data." },
      { letter: "D", text: "Adding and removing replicas on a schedule is manual capacity management with a coarse granularity, and each replica is a full instance while it exists." }
    ],
    source: '<a href="https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-serverless-v2.html" target="_blank" rel="noopener">Aurora Serverless v2</a>'
  }

];
