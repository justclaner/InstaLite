Change ec2 public domain ipv4 correspondingly.

Run
`ssh -i ~/nets2120/instalite-jokr-backend.pem -L 8998:localhost:8998 hadoop@ec2-3-235-1-35.compute-1.amazonaws.com`

For EC2
first run:
`ssh -i "~/nets2120/instalite-jokr-backend.pem" ubuntu@ec2-54-158-229-227.compute-1.amazonaws.com`

copy .env files over
`scp -i ~/nets2120/instalite-jokr-backend.pem ~/nets2120/InstaLite/project-instalite-jokr/.env ubuntu@ec2-54-158-229-227.compute-1.amazonaws.com:~/nets2120/project-instalite-jokr/`

`scp -i ~/nets2120/instalite-jokr-backend.pem ~/nets2120/InstaLite/project-instalite-jokr/backend/ranking/.env ubuntu@ec2-54-158-229-227.compute-1.amazonaws.com:~/nets2120/project-instalite-jokr/backend/ranking/`

`scp -i ~/nets2120/instalite-jokr-backend.pem ~/nets2120/InstaLite/project-instalite-jokr/backend/ranking_mwe/.env ubuntu@ec2-54-158-229-227.compute-1.amazonaws.com:~/nets2120/project-instalite-jokr/backend/ranking_mwe/`

start timer to run adsorption every hour
`crontab -e`
insert if not already
`*/5 * * * * cd /home/ubuntu/nets2120/project-instalite-jokr/backend/ranking_mwe && /usr/bin/npm run ranking >> /home/ubuntu/nets2120/project-instalite-jokr/backend/ranking_mwe/cron.log 2>&1`

`* * * * * cd /home/ubuntu/nets2120/project-instalite-jokr/backend/ranking_mwe && /usr/bin/npm run test >> /home/ubuntu/nets2120/project-instalite-jokr/backend/ranking_mwe/cron2.log 2>&1`


updating nginx react
first delete files before doing anything
delete dist folder in both locations

build files
`scp -i ~/nets2120/instalite-jokr-backend.pem -r ~/nets2120/Instalite/project-instalite-jokr/frontend/dist/ ubuntu@ec2-54-158-229-227.compute-1.amazonaws.com:/var/www/instalite/dist/`


test nginx server
`sudo nginx -t`

restart nginx server
`sudo systemctl restart nginx`