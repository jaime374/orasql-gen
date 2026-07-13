declare module 'oracledb' {
  const OUT_FORMAT_OBJECT: number;

  interface ConnectionAttributes {
    user: string;
    password: string;
    connectString: string;
  }

  interface ExecuteOptions {
    outFormat?: number;
  }

  interface Result<T> {
    rows?: T[];
    rowsAffected?: number;
  }

  interface Connection {
    execute<T = any>(
      sql: string,
      binds?: Record<string, any> | any[],
      options?: ExecuteOptions
    ): Promise<Result<T>>;
    close(): Promise<void>;
  }

  function getConnection(attrs: ConnectionAttributes): Promise<Connection>;

  interface ClientOptions {
    libDir?: string;
  }
  function initOracleClient(options?: ClientOptions): void;

  export { OUT_FORMAT_OBJECT, Connection, ConnectionAttributes, ExecuteOptions, Result, getConnection, initOracleClient };
}
