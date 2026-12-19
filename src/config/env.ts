import dotenv from "dotenv";

dotenv.config();
const config = {
  port: Number(process.env.PORT),
  //process.env reads data from env file. url and others 
  databaseUrl: process.env.DATABASE_URL as string,
  jwtSecret: process.env.JWT_SECRET as string,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN,
};

export default config;