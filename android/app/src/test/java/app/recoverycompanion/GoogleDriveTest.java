package app.recoverycompanion;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertThrows;

import java.io.IOException;
import org.junit.Test;

public class GoogleDriveTest {
    @Test public void uploadSessionMustBeAnHttpsDriveUploadBeforeSendingBytes() throws IOException {
        String endpoint = "https://www.googleapis.com/upload/drive/v3/files";
        String query = "?uploadType=resumable&upload_id=fixture";
        for (String target : new String[]{endpoint, endpoint + "/older-file"}) {
            assertEquals(target + query, GoogleDrive.uploadLocation(target + query));
        }
        for (String invalid : new String[]{null, endpoint, endpoint + "?upload_id=", endpoint + query + "#fragment",
                endpoint.replace("https:", "http:") + query, endpoint.replace(".com", ".com.example.invalid") + query,
                endpoint.replace(".com", ".com@other.invalid") + query, endpoint.replace("/upload", "") + query,
                endpoint + "/../other" + query}) {
            assertThrows(IOException.class, () -> GoogleDrive.uploadLocation(invalid));
        }
    }
}
