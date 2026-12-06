# Tetris on AWS EKS using Fargate

In this project, I deployed a Tetris application on Amazon EKS using AWS Fargate and exposed it to the internet using an AWS Application Load Balancer (ALB).

While building this, I learned how Kubernetes works with AWS services, how Fargate runs pods without managing EC2 worker nodes, and how the AWS Load Balancer Controller connects Kubernetes Ingress with AWS load balancers.

## Live Deployed Application

![Live Tetris App](live-tetris-app.jpg)

## Architecture

```text
                    Internet
                       |
                       v
              Application Load Balancer
                       |
                  HTTP : 80
                       |
                       v
                  Target Group
                   IP : 3000
                       |
              +--------+--------+
              |                 |
              v                 v
          Fargate Pod 1     Fargate Pod 2
              |                 |
              +--------+--------+
                       |
                       v
                 Tetris App
```

The AWS Load Balancer Controller manages the ALB based on the Kubernetes Ingress configuration.

## Tech Stack

- **Amazon EKS:** Used to run and manage the Kubernetes cluster.
- **AWS Fargate:** Runs application pods without managing EC2 worker nodes.
- **Amazon ECR:** Stores the Docker image of the Tetris application.
- **Kubernetes:** Used for deploying and managing the application.
- **AWS Load Balancer Controller:** Connects Kubernetes Ingress with AWS load balancers.
- **Application Load Balancer:** Handles incoming HTTP traffic and forwards it to application pods.
- **Helm:** Used to install the AWS Load Balancer Controller.
- **AWS CLI and kubectl:** Used to manage AWS and Kubernetes resources.

## How the Setup Works

### 1. Container Image

I used Amazon ECR to store the container image of the Tetris application.

The image was pushed to a private ECR repository and used by the Kubernetes Deployment.

### 2. EKS and Fargate

I created an EKS cluster named `tetris-cluster` and used Fargate to run the application pods.

Fargate is useful because I don't have to create or manage EC2 worker nodes for these pods.

The application was deployed in a separate namespace:

```text
tetris-namespace
```

### 3. Kubernetes Service

I created a ClusterIP Service named `tetris-service`.

It exposes the application on port 80 and forwards traffic to port 3000 inside the application pods.

```text
Service Port: 80
Target Port: 3000
Service Type: ClusterIP
```

The Service gives the application a stable endpoint even when pod IP addresses change.

### 4. AWS Load Balancer Controller

I installed the AWS Load Balancer Controller using Helm in the `kube-system` namespace.

The controller watches Kubernetes Ingress resources and creates the required AWS load balancer resources.

For this to work, I configured IAM Roles for Service Accounts (IRSA).

IRSA allows the controller's Kubernetes ServiceAccount to use an IAM role and access AWS APIs without storing AWS credentials inside the pods.

### 5. Ingress and ALB

I created a Kubernetes Ingress named `tetris-ingress`.

The important annotations used were:

```yaml
alb.ingress.kubernetes.io/scheme: internet-facing
alb.ingress.kubernetes.io/target-type: ip
alb.ingress.kubernetes.io/healthcheck-path: /
alb.ingress.kubernetes.io/listen-ports: '[{"HTTP":80}]'
```

After applying the Ingress, the AWS Load Balancer Controller automatically created:

- An internet-facing Application Load Balancer.
- An HTTP listener on port 80.
- A Target Group on port 3000.
- Target registrations for the application pod IPs.

I used `target-type: ip` because my application was running on Fargate. In this mode, the ALB sends traffic directly to the pod IPs instead of routing through EC2 worker nodes.

## Final Configuration

| Component | Configuration |
|---|---|
| AWS Region | `ap-south-1` |
| EKS Cluster | `tetris-cluster` |
| Namespace | `tetris-namespace` |
| Compute | AWS Fargate |
| Container Registry | Amazon ECR |
| Kubernetes Service | `tetris-service` |
| Ingress | `tetris-ingress` |
| Ingress Class | `alb` |
| ALB Scheme | Internet-facing |
| Listener | HTTP : 80 |
| Target Type | IP |
| Target Port | 3000 |

## Verification

After applying the Ingress, I checked whether the ALB was created:

```bash
kubectl get ingress -n tetris-namespace
```

I also checked the AWS target group:

```bash
aws elbv2 describe-target-groups \
  --region ap-south-1
```

To check whether the application pods were healthy:

```bash
aws elbv2 describe-target-health \
  --target-group-arn <TARGET_GROUP_ARN> \
  --region ap-south-1
```

Both Fargate pod IPs were successfully registered and showed `healthy`.

Finally, I opened the ALB DNS address in my browser and confirmed that the Tetris application was accessible over the internet.

## Problems I Faced

While building this project, I faced a few challenges that helped me understand AWS networking and Kubernetes better.

1. **ECR Image Pull Issues:** Fargate pods could not pull images from private ECR initially. I configured `ecr.api` and `ecr.dkr` VPC endpoints and learned about the network access required for image layers stored in S3.

2. **Controller Image Pull Issues:** The AWS Load Balancer Controller image could not be pulled from the public ECR repository. I configured a NAT Gateway to provide internet access to workloads in private subnets.

3. **AWS Load Balancer Controller Setup:** Setting up the controller was challenging because of IAM permissions, OIDC, IRSA and webhook issues. I had to troubleshoot these before the controller could process Ingress resources properly.

4. **Ingress Address Not Appearing:** My Ingress was created, but the ALB address was not appearing initially. I investigated the controller, webhook and IAM configuration until the ALB was provisioned successfully.

5. **Old CloudFormation Stacks:** I found older CloudFormation stack entries from previous installations. Some had termination protection enabled, so I had to inspect and clean up the related resources carefully.

6. **ALB Connection Timeout:** The ALB was active and both Fargate pods were healthy, but the application initially timed out in the browser. I investigated security groups and network connectivity before getting the application accessible.

These issues helped me understand how AWS networking, IAM, Kubernetes and load balancing work together.

## What I Learned

Through this project, I got hands-on experience with:

- Deploying applications on Amazon EKS.
- Running Kubernetes pods using AWS Fargate.
- Using Amazon ECR for private container images.
- Working with Kubernetes Deployments, Services and Ingress.
- Installing and configuring AWS Load Balancer Controller.
- Understanding IAM Roles for Service Accounts and OIDC.
- Understanding ALB listeners, target groups and health checks.
- Using IP-based target registration with Fargate.
- Troubleshooting AWS security groups and Kubernetes networking.


**Project Status:** Successfully deployed and accessible through an AWS Application Load Balancer.

This project helped me understand how Kubernetes and AWS services work together to deploy and expose an application.