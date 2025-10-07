# Overview
InstaLite is a social media platform built to emulate Instagram. The platform includes a host of features such as creating user profiles, associating users with actors based on matching images, posting and interacting with image content, chatting with friends, and searching for posts and profiles. Click here for an [overview](https://github.com/upenn-nets-2120/project-instalite-jokr/blob/main/NETS%202120%20Instalite%20Jokr%20Final%20Report.pdf)!

### User Account Features

**Signup**

- Users register with login credentials and personal information.

- Passwords are securely salted and hashed using bcrypt.

- Users upload a profile selfie, which is matched to celebrity actors using image embeddings and ChromaDB.

**Actor Matching**
- The top 5 matching actors are presented for the user to select from.
  
  ![associated actors](https://github.com/upenn-nets-2120/project-instalite-jokr/blob/main/images/associated-actor.png)

**Login**
- Secure login is implemented with hashed password verification.

### Core Features
**Main Feed**

![main feed](https://github.com/upenn-nets-2120/project-instalite-jokr/blob/main/images/main-feed.png)

Displays posts from:

- Friends

- Followed hashtags

- Popular public content (based on Spark-ranked SocialRank)

- Federated posts via Kafka

  ![a post](https://github.com/upenn-nets-2120/project-instalite-jokr/blob/main/images/post.png)

**Friends** 
- Users can add/remove friends.

  ![friend list](https://github.com/upenn-nets-2120/project-instalite-jokr/blob/main/images/friend-list.png)

**Chat System**
- Users can create group chats or one-on-one conversations.

  ![making a group chat](https://github.com/upenn-nets-2120/project-instalite-jokr/blob/main/images/creating-group-chat.png)

  ![a group chat](https://github.com/upenn-nets-2120/project-instalite-jokr/blob/main/images/group-chat2.png)

- Chat data is stored persistently and supports invitations and timestamps.

## List of Source files 
All source files are located in the `backend` and `frontend` folders. 

## Declaration
We declare that all code in this project was written by us and not copied from the internet or any other source nor group.

## Instructions for building and running this project
- Clone the repository
- Create AWS instances
    - EC2 (backend)
        - Choose instance type t2.micro.. In (Security > Inbound Rules), add rules to allow TCP and SSH from your IP (or any other addresses if required).
        - In the <ins>Key pair (login)</ins> section, create a keypair and download it. Put this in the root of your repository.
        - On the left sidebar, go to <ins>Elastic Block Store > Volumes</ins> and click on the volume ID of the volume that has the EC2's Instance ID on its attached resources.
    - Aurora and RDS (database)
        - Instance type db.t4g.micro is sufficient. At the top right, go to <ins>Actions > Set up EC2 connection</ins> and select the EC2 instance that you just created to create security groups linking together the RDS and EC2 instances.
        - For debugging purposes, you can allow public read access by first going to the top right and navigating to <ins>Modify > Connectivity > Additional Configuration</ins> and selecting "Publicly accessible". Then, scroll to the bottom of the page, click Continue and then click on Modify DB Instance.
    - S3 (images)
    - ChromaDB (face embeddings)
    - EMR (spark livy jobs)
        - Add these installed applications:
            - Hadoop 3.4.1
            - Hive 3.1.3
            - JupyterEnterpriseGateway 2.6.0
            - Livy 0.8.0
            - Spark 3.5.4
        - In <ins>Security configuration and EC2 key pair</ins>, choose the EC2 (backend) keypair that you created.
        - Add to the same VPC as EC2.
        - If EMR fails to launch due to unsupported instance type, clone and this time on the Create cluster screen go to <ins>Networking - *required* > Subnet > Browse </ins> and select a Subnet in a different zone (i.e. us-east-1a).
- Create .env file with the corresponding information
    ```
    DATABASE_SERVER=[RDS Endpoint URL]
    DATABASE_NAME=[name of database]
    DATABASE_USER=[username]
    DATABASE_PASSWORD=[password]
    S3_BUCKET_NAME=[bucket of s3]
    AWS_REGION=[region (i.e "us-east-1")]
    AWS_ACCESS_KEY_ID=[access key]
    AWS_SECRET_ACCESS_KEY=[secret key]
    AUTH_TOKEN=[auth token]
    OPENAI_API_KEY=[api key plaintext]
    USE_PERSISTENCE=TRUE
    ```
- Install dependencies and setup configurations for the backend
    - Copy .env file into the EC2 instance (for the backend)
        ```
        scp -i ~/nets2120/instalite-jokr-backend.pem ~/<root-path>/project-instalite-jokr/.env ubuntu@ec2-100-26-33-115.compute-1.amazonaws.com:~/<root-path>/project-instalite-jokr/
        ```
    - SSH into your EC2 (backend) instance. For each SSH tunnel, make sure it is in a separate terminal.
        ```
        ssh -i <path to keypair> ubuntu@<EC2 Public IPv4 DNS>
        ```
    - Install the following libraries using sudo apt install (or any other method):
        - git
        - nvm
        - node
        - npm
        - openjdk-11-jdk  (Java 11 for EMR)
        - (any other required libraries)
    - Clone the repository in the SSH Tunnel EC2 instance terminal again. You might need to sign into git.
    - Navigate to <ins>/project-instalite-jokr/backend</ins> and run `npm install`. If the EC2 terminal starts hanging, then it is likely that the npm libraries in this project are too large to install all at once for the instance type (t2.micro). In this case, stop the instance and start it again. npm install libraries individually (listed in package.json), or attempt using the project and install a package whenever it throws an error for missing dependencies. Never run `npm run build`, as it will also likely crash the instance.
    - If tensor flow errors occur, run `npm ci && npm rebuild @tensorflow/tfjs-node --build-from-source && npm install -S langchain`.

    - Navigate to <ins>/project-instalite-jokr/frontend</ins> and run `npm install` from the frontend folder. Repeat steps above if the EC2 instance crashes.
- Start ChromaDB
    - Unzip chroma_db.zip and run:
        ```
        source ./run-chroma.sh
        ```
- SSH Tunnel to Kafka (replace the EC2 IPv4 DNS as needed):
    ```
    ssh -i <path to kafka ssh keypair> -4 -L 9092:localhost:9092 sshtunnel@ec2-18-218-240-208.us-east-2.compute.amazonaws.com
    ```
- SSH Tunnel into EMR
    ```
    ssh -i <path to ec2 backend keypair> -L 8998:localhost:8998 hadoop@<EMR Primary node public DNS>
    ```
    - Run `crontab -e`, scroll to the bottom, and paste in
        ```
        0 * * * * cd /home/ubuntu/<path to repository>/project-instalite-jokr/backend/ranking_mwe && /usr/bin/npm run ranking >> /home/ubuntu/<path to repository>/project-instalite-jokr/backend/ranking_mwe/cron.log 2>&1
        ```
        This will create a cronjob that does `npm run ranking` in <ins>/project-instalite-jokr/backend/ranking_mwe</ins> every hour. This launches a spark livy job on the EMR cluster, does the adsorption algorithm, and updates the results in the RDS database.
    - Save with Ctrl + O and exit with Ctrl + X.
- Start the backend server by running `npm run start-server` in <ins>project-instalite-jokr/backend</ins>

## Setting up the Frontend
The only thing to change here is the serverUrl variable located at `project-instalite-jokr/frontend/config.js` to the corresponding EC2 backend public IPv4.

- Start the frontend by running `npm run dev` in <ins>project-instalite-jokr/frontend</ins>
- Navigate in the browser to `<frontend-ip>:<port>/login`

## Cleaning up the project
Once you are ready to stop and clean up, simply stop all instances. The order in which this is done does not matter. Make sure to change variables in all .env, config.js, and config.json files when necessary.

## Contributors
Team Name: Jokr
- Justin Zou: jclaner@seas.upenn.edu
- Omar El Nesr: oelnesr@seas.upenn.edu
- Kavya Venkatesan: kavyav@seas.upenn.edu
- Rachel Nguyen: cnguyen@brynmawr.edu
