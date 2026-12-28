CREATE TABLE IF NOT EXISTS profiles(owner TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS saved(owner TEXT NOT NULL, url TEXT NOT NULL, title TEXT NOT NULL, deadline TEXT, status TEXT NOT NULL, notes TEXT NOT NULL, PRIMARY KEY(owner,url));
CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires);
CREATE TABLE IF NOT EXISTS speaker_desks(owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS community_picks(owner TEXT NOT NULL,url TEXT NOT NULL,note TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(owner,url));
CREATE TRIGGER IF NOT EXISTS desk_insert_picks AFTER INSERT ON speaker_desks BEGIN
  INSERT OR REPLACE INTO community_picks SELECT NEW.owner,json_extract(value,'$.cfpUrl'),substr(json_extract(value,'$.pick.note'),1,1000),json_extract(value,'$.pick.at') FROM json_each(NEW.data,'$.desk.cfps') WHERE json_type(value,'$.pick.note')='text' AND json_type(value,'$.pick.at')='integer' AND json_type(value,'$.cfpUrl')='text';
END;
CREATE TRIGGER IF NOT EXISTS desk_update_picks AFTER UPDATE OF data ON speaker_desks BEGIN
  DELETE FROM community_picks WHERE owner=NEW.owner;
  INSERT OR REPLACE INTO community_picks SELECT NEW.owner,json_extract(value,'$.cfpUrl'),substr(json_extract(value,'$.pick.note'),1,1000),json_extract(value,'$.pick.at') FROM json_each(NEW.data,'$.desk.cfps') WHERE json_type(value,'$.pick.note')='text' AND json_type(value,'$.pick.at')='integer' AND json_type(value,'$.cfpUrl')='text';
END;
CREATE TABLE IF NOT EXISTS talks(owner TEXT NOT NULL,id TEXT NOT NULL,title TEXT NOT NULL,abstract TEXT NOT NULL,revision INTEGER NOT NULL,PRIMARY KEY(owner,id));
